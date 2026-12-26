package dev.crcardoza.hireflow;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class HireFlow {
    public static void main(String[] args) {
        SpringApplication.run(HireFlow.class, args);
    }
}
