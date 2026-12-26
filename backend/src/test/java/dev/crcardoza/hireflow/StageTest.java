package dev.crcardoza.hireflow;

import java.time.Instant;
import java.util.Arrays;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import static org.assertj.core.api.Assertions.*;
import static dev.crcardoza.hireflow.Recruitment.*;
import static dev.crcardoza.hireflow.Recruitment.Stage.*;

class StageTest {
    private void allowed(Stage from,Stage... next) {
        assertThat(Arrays.stream(Stage.values()).filter(from::permits))
            .as("valid transitions from %s",from).containsExactlyInAnyOrder(next);
    }

    @Test void onlyValidStageTransitionsAreAllowed() {
        allowed(APPLIED,SHORTLISTED,REJECTED);
        allowed(SHORTLISTED,INTERVIEW,REJECTED);
        allowed(INTERVIEW,HIRED,REJECTED);
        allowed(HIRED);
        allowed(REJECTED);
    }

    @Test void onlyInterviewsAcceptDatesAndTheyMustBeStrictlyInTheFuture() {
        var now=Instant.parse("2026-01-01T12:00:00Z");
        assertThatThrownBy(()->new Decision(INTERVIEW,now).verify(SHORTLISTED,now))
            .isInstanceOf(ResponseStatusException.class);
        assertThatThrownBy(()->new Decision(HIRED,now.plusSeconds(1)).verify(INTERVIEW,now))
            .isInstanceOf(ResponseStatusException.class);
        assertThatCode(()->new Decision(INTERVIEW,now.plusSeconds(1)).verify(SHORTLISTED,now))
            .doesNotThrowAnyException();
    }
}
