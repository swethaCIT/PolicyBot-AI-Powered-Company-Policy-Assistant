package com.policybot.backend;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.policybot.backend.repository.DocumentRepository;
import com.policybot.backend.service.RagService;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.ArgumentCaptor;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.Filter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class PolicyBotBackendApplicationTests {

    @TempDir
    static Path tempUploadDir;

    @DynamicPropertySource
    static void registerUploadDir(DynamicPropertyRegistry registry) {
        registry.add("app.upload.dir", () -> tempUploadDir.toAbsolutePath().toString());
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private DocumentRepository documentRepository;

    @MockitoBean
    private VectorStore vectorStore;

    @MockitoBean
    private ChatModel chatModel;

    @BeforeEach
    void setUp() {
        documentRepository.deleteAll();
        reset(vectorStore, chatModel);
    }

    @Test
    void healthEndpointReturnsUp() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.service").value("policybot-backend"));
    }

    @Test
    void uploadIndexesPdfWithPageMetadataAndDeleteCleansUp() throws Exception {
        byte[] validPdfBytes = createSamplePdf(
                "Employees receive 20 days of paid annual leave per calendar year.",
                "Unused annual leave up to 5 days may be carried forward to Q1."
        );

        MockMultipartFile pdfFile = new MockMultipartFile(
                "file",
                "leave-policy.pdf",
                "application/pdf",
                validPdfBytes
        );

        MvcResult uploadResult = mockMvc.perform(multipart("/api/documents/upload").file(pdfFile))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.filename").value("leave-policy.pdf"))
                .andExpect(jsonPath("$.status").value("INDEXED"))
                .andExpect(jsonPath("$.uploadedAt").isNotEmpty())
                .andReturn();

        JsonNode created = objectMapper.readTree(uploadResult.getResponse().getContentAsString());
        long documentId = created.get("id").asLong();
        Path storedPath = Path.of(created.get("filePath").asText());
        assertThat(Files.exists(storedPath)).isTrue();

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Document>> chunksCaptor = ArgumentCaptor.forClass(List.class);
        verify(vectorStore).add(chunksCaptor.capture());

        List<Document> indexedChunks = chunksCaptor.getValue();
        assertThat(indexedChunks).hasSizeGreaterThanOrEqualTo(2);
        assertThat(indexedChunks).allSatisfy(chunk -> {
            assertThat(chunk.getMetadata().get("documentId")).isEqualTo(documentId);
            assertThat(chunk.getMetadata().get("filename")).isEqualTo("leave-policy.pdf");
            assertThat(chunk.getMetadata().get("pageNumber")).isIn(1, 2);
        });

        mockMvc.perform(get("/api/documents"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(documentId))
                .andExpect(jsonPath("$[0].status").value("INDEXED"));

        mockMvc.perform(delete("/api/documents/{id}", documentId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(documentId));

        verify(vectorStore).delete(any(Filter.Expression.class));
        assertThat(Files.exists(storedPath)).isFalse();
        assertThat(documentRepository.findById(documentId)).isEmpty();
    }

    @Test
    void uploadCorruptedPdfIsRejectedWithoutSaving() throws Exception {
        MockMultipartFile corruptedPdf = new MockMultipartFile(
                "file",
                "corrupted.pdf",
                "application/pdf",
                "not actually a pdf binary".getBytes(StandardCharsets.UTF_8)
        );

        mockMvc.perform(multipart("/api/documents/upload").file(corruptedPdf))
                .andExpect(status().isBadRequest());

        assertThat(documentRepository.count()).isZero();
        verify(vectorStore, never()).add(any());
    }

    @Test
    void uploadBlankPdfWithoutTextIsRejected() throws Exception {
        byte[] blankPdfBytes = createSamplePdf("   ");
        MockMultipartFile blankPdf = new MockMultipartFile(
                "file",
                "blank.pdf",
                "application/pdf",
                blankPdfBytes
        );

        mockMvc.perform(multipart("/api/documents/upload").file(blankPdf))
                .andExpect(status().isBadRequest());

        assertThat(documentRepository.count()).isZero();
        verify(vectorStore, never()).add(any());
    }

    @Test
    void uploadNonPdfFileIsRejected() throws Exception {
        MockMultipartFile textFile = new MockMultipartFile(
                "file",
                "notes.txt",
                "text/plain",
                "Not a PDF".getBytes(StandardCharsets.UTF_8)
        );

        mockMvc.perform(multipart("/api/documents/upload").file(textFile))
                .andExpect(status().isBadRequest());
    }

    @Test
    void chatAskReturnsGroundedAnswerWithSources() throws Exception {
        Document chunk1 = new Document(
                "Employees are entitled to 20 paid annual leave days per year.",
                Map.of("documentId", 1L, "filename", "01_Employee_Leave_Policy.pdf", "pageNumber", 2)
        );
        Document chunk2 = new Document(
                "Leave requests must be submitted at least 5 business days in advance.",
                Map.of("documentId", 1L, "filename", "01_Employee_Leave_Policy.pdf", "pageNumber", 2)
        );
        when(vectorStore.similaritySearch(any(SearchRequest.class)))
                .thenReturn(List.of(chunk1, chunk2));

        when(chatModel.call(any(Prompt.class)))
                .thenReturn(new ChatResponse(List.of(
                        new Generation(new AssistantMessage("Employees receive 20 paid annual leave days per year."))
                )));

        mockMvc.perform(post("/api/chat/ask")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"question\":\"How many annual leave days do employees get?\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.answer").value("Employees receive 20 paid annual leave days per year."))
                .andExpect(jsonPath("$.sources.length()").value(1))
                .andExpect(jsonPath("$.sources[0].documentId").value(1))
                .andExpect(jsonPath("$.sources[0].filename").value("01_Employee_Leave_Policy.pdf"))
                .andExpect(jsonPath("$.sources[0].pageNumber").value(2));
    }

    @Test
    void chatAskReturnsFallbackWhenNoRelevantChunksFound() throws Exception {
        when(vectorStore.similaritySearch(any(SearchRequest.class)))
                .thenReturn(List.of());

        mockMvc.perform(post("/api/chat/ask")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"question\":\"What is the company crypto trading policy?\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.answer").value(RagService.NO_RELEVANT_INFO_MESSAGE))
                .andExpect(jsonPath("$.sources.length()").value(0));

        verify(chatModel, never()).call(any(Prompt.class));
    }

    @Test
    void chatAskRejectsBlankQuestion() throws Exception {
        mockMvc.perform(post("/api/chat/ask")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"question\":\"   \"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void deleteMissingDocumentReturnsNotFound() throws Exception {
        mockMvc.perform(delete("/api/documents/{id}", 99999L))
                .andExpect(status().isNotFound());
    }

    @Test
    void corsAllowsReactFrontendOrigin() throws Exception {
        mockMvc.perform(options("/api/chat/ask")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
    }

    private byte[] createSamplePdf(String... pageTexts) throws IOException {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDType1Font font = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            for (String text : pageTexts) {
                PDPage page = new PDPage();
                doc.addPage(page);
                try (PDPageContentStream contentStream = new PDPageContentStream(doc, page)) {
                    contentStream.beginText();
                    contentStream.setFont(font, 12);
                    contentStream.newLineAtOffset(50, 700);
                    contentStream.showText(text);
                    contentStream.endText();
                }
            }
            doc.save(out);
            return out.toByteArray();
        }
    }
}
