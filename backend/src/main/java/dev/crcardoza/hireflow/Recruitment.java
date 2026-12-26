package dev.crcardoza.hireflow;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import jakarta.validation.constraints.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

final class Recruitment {
    static final String CANDIDATE = "Alex Rivera";

    enum Role { CANDIDATE, RECRUITER }
    enum Mode { HYBRID, REMOTE, ONSITE }
    enum Stage {
        APPLIED, SHORTLISTED, INTERVIEW, HIRED, REJECTED;

        boolean permits(Stage target) {
            return switch (this) {
                case APPLIED -> target == SHORTLISTED || target == REJECTED;
                case SHORTLISTED -> target == INTERVIEW || target == REJECTED;
                case INTERVIEW -> target == HIRED || target == REJECTED;
                case HIRED, REJECTED -> false;
            };
        }
    }

    record JobDraft(@NotBlank @Size(max=90) String title, @NotBlank @Size(max=60) String city,
                    @NotNull Mode mode, @NotBlank @Size(max=1600) String description,
                    @Min(1000) @Max(1000000) int salary) {}
    record RoleChoice(@NotNull Role role) {}
    record Availability(@NotNull Boolean open) {}
    record Decision(@NotNull Stage stage, Instant interviewAt) {
        void verify(Stage from, Instant now) {
            if (!from.permits(stage)) throw new ResponseStatusException(CONFLICT);
            if (stage == Stage.INTERVIEW && (interviewAt == null || !interviewAt.isAfter(now)))
                throw new ResponseStatusException(BAD_REQUEST);
            if (stage != Stage.INTERVIEW && interviewAt != null) throw new ResponseStatusException(BAD_REQUEST);
        }
    }
    record Job(UUID id, String title, String city, Mode mode, String description,
               int salary, boolean open, String sampleKey) {}
    record Application(UUID id, UUID job, String applicant, Stage stage, Instant interviewAt) {}
    record Workspace(Role role, List<Job> jobs, List<Application> applications) {}
}
