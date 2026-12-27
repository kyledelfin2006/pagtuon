package com.pagtuon.scenario.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** The level says which hint is meant, so that sending the same request again does not reveal another one. */
public record HintRequest(@NotBlank @Size(max = 100) String stepId, @NotNull @Min(1) Integer level) {
}
