package com.laundryku.backend.config;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.*;
@Configuration
public class WebConfig implements WebMvcConfigurer {
    /** Alamat frontend yang boleh memanggil API, pisahkan dengan koma. Saat deploy isi CORS_ORIGINS. */
    @Value("${CORS_ORIGINS:http://localhost:5173}")
    private String[] allowedOrigins;

    @Override public void addCorsMappings(CorsRegistry r) {
        r.addMapping("/api/**").allowedOriginPatterns(allowedOrigins)
         .allowedMethods("GET","POST","PUT","PATCH","DELETE","OPTIONS").allowedHeaders("*");
    }
}
