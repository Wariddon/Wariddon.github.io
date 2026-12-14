package com.example.bookroom.availability;

import java.time.Duration;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

// บริการวันหยุด "ปลอม" ในแอปเดียวกัน ใช้ทดลองในคอร์ส: ตั้ง stub.delay / stub.fail เพื่อจำลองบริการช้า/ล่ม
// (ระบบจริงจะเรียกบริการภายนอก)
@RestController
public class StubHolidayController {
    private static final Map<String, String> HOLIDAYS = Map.of(
            "2027-01-01", "วันขึ้นปีใหม่", "2027-04-13", "วันสงกรานต์", "2027-12-31", "วันสิ้นปี");

    private final Duration delay;
    private final boolean fail;

    public StubHolidayController(@Value("${stub.delay:0ms}") Duration delay, @Value("${stub.fail:false}") boolean fail) {
        this.delay = delay;
        this.fail = fail;
    }

    @GetMapping("/stub/holidays/{date}")
    public Mono<HolidayClient.Holiday> holiday(@PathVariable String date) {
        if (fail) {
            return Mono.error(new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE));
        }
        String name = HOLIDAYS.get(date);
        // Mono.delay* ไม่จอง thread ระหว่างรอ: ตั้งเวลาไว้กับ scheduler แล้วปล่อย thread ไปทำงานอื่น
        return Mono.just(new HolidayClient.Holiday(date, name != null, name)).delayElement(delay);
    }
}
