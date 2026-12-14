package com.example.bookroom.web;

import io.micrometer.context.ContextRegistry;
import java.util.UUID;
import org.slf4j.MDC;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

// ใน WebFlux request หนึ่งอาจวิ่งผ่านหลาย thread ใช้ ThreadLocal/MDC ตรง ๆ ไม่ได้
// จึงเก็บ request id ไว้ใน Reactor Context (ผูกกับ subscription) แล้วให้ context-propagation คัดลอกลง MDC ให้ทุกครั้งที่เปลี่ยน thread
@Component
public class RequestIdFilter implements WebFilter {
    public static final String KEY = "requestId";

    static {
        ContextRegistry.getInstance().registerThreadLocalAccessor(
                KEY, () -> MDC.get(KEY), v -> MDC.put(KEY, v), () -> MDC.remove(KEY));
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        String id = exchange.getRequest().getHeaders().getFirst("X-Request-Id");
        if (id == null || id.isBlank() || id.length() > 64) {
            id = UUID.randomUUID().toString().substring(0, 8);
        }
        exchange.getResponse().getHeaders().set("X-Request-Id", id);
        return chain.filter(exchange).contextWrite(ctx -> ctx.put(KEY, exchange.getResponse().getHeaders().getFirst("X-Request-Id")));
    }
}
