package com.policybot.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Source citation referencing a matched policy PDF and page number.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SourceReference {

    private Long documentId;
    private String filename;
    private Integer pageNumber;
}
