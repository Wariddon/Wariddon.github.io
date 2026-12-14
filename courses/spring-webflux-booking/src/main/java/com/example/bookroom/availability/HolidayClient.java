package com.example.bookroom.availability;

import java.time.Duration;
import java.time.LocalDate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import reactor.core.publisher.Mono;
import reactor.util.retry.Retry;

// เรียกบริการวันหยุดภายนอกด้วย WebClient (non-blocking HTTP client ของ WebFlux)
@Component
public class HolidayClient {
    private static final Logger log = LoggerFactory.getLogger(HolidayClient.class);

    private final WebClient http;
    private final Duration timeout;

    public HolidayClient(WebClient.Builder builder,
                         @Value("${holiday.base-url}") String baseUrl,
                         @Value("${holiday.timeout}") Duration timeout) {
        this.http = builder.baseUrl(baseUrl).build();
        this.timeout = timeout;
    }

    public record Holiday(String date, boolean holiday, String name) {
    }

    public Mono<Holiday> lookup(LocalDate date) {
        return http.get().uri("/holidays/{date}", date)
                .retrieve()
                .bodyToMono(Holiday.class)
                // timeout ต่อครั้ง: บริการภายนอกช้า ห้ามลาก request ของเราให้ช้าตาม
                .timeout(timeout)
                // ลองใหม่ 2 ครั้ง (รอ 100ms, 200ms + jitter) เฉพาะ error ที่ลองใหม่แล้วมีโอกาสหาย
                .retryWhen(Retry.backoff(2, Duration.ofMillis(100)).filter(HolidayClient::retryable)
                        .doBeforeRetry(s -> log.warn("holiday retry #{} after {}", s.totalRetries() + 1, s.failure().toString())))
                // ล้มทุกครั้ง: ไม่ทำให้ทั้ง request ล้ม ตอบว่า "ไม่ทราบ" แทน
                .onErrorResume(e -> {
                    log.warn("holiday lookup failed, using fallback: {}", e.toString());
                    return Mono.just(new Holiday(date.toString(), false, "ไม่ทราบ (บริการวันหยุดไม่ตอบ)"));
                });
    }

    static boolean retryable(Throwable e) {
        if (e instanceof WebClientResponseException w) {
            return w.getStatusCode().is5xxServerError(); // 4xx = เราส่งผิด ลองใหม่ก็ผิดเหมือนเดิม
        }
        return true; // timeout, connection refused
    }
}
