package com.laundryku.backend.exception;
import java.util.Map;
public record ApiError(String code, String message, Map<String, String> fields) {}
