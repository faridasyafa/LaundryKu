package com.laundryku.backend.controller;
import com.laundryku.backend.model.User;
import com.laundryku.backend.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController @RequestMapping("/api/auth") @RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody Map<String, String> body) {
        return authService.login(body.get("username"), body.get("password"));
    }

    @PostMapping("/logout")
    public Map<String, Boolean> logout(@RequestHeader(value = "Authorization", required = false) String auth) {
        authService.logout(auth);
        return Map.of("ok", true);
    }

    @GetMapping("/me")
    public User me(@RequestHeader(value = "Authorization", required = false) String auth) {
        return authService.validateToken(auth);
    }
}
