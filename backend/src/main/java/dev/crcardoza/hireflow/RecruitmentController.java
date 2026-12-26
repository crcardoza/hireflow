package dev.crcardoza.hireflow;

import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import java.util.UUID;
import java.time.Duration;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.UNAUTHORIZED;
import static dev.crcardoza.hireflow.Recruitment.*;

@RestController
@RequestMapping("/api")
public class RecruitmentController {
    private final RecruitmentService service;
    public RecruitmentController(RecruitmentService service) { this.service=service; }

    private UUID current(HttpSession session) {
        Object id=session.getAttribute("workspace");
        if(id==null) throw new ResponseStatusException(UNAUTHORIZED);
        return (UUID)id;
    }
    @GetMapping("/workspace")
    Workspace workspace(HttpSession session) {
        synchronized(session) {
            if(session.getCreationTime()+Duration.ofMinutes(30).toMillis()<=System.currentTimeMillis()) {
                session.invalidate();
                throw new ResponseStatusException(UNAUTHORIZED);
            }
            if(session.getAttribute("workspace")==null) session.setAttribute("workspace",UUID.randomUUID());
            return service.open(current(session));
        }
    }
    @PostMapping(value="/role",consumes="application/json")
    Workspace role(HttpSession session,@Valid @RequestBody RoleChoice choice) {
        return service.switchRole(current(session),choice.role());
    }
    @PostMapping(value="/jobs",consumes="application/json")
    Workspace publish(HttpSession session,@Valid @RequestBody JobDraft draft) {
        return service.publish(current(session),draft);
    }
    @PostMapping(value="/jobs/{job}/availability",consumes="application/json")
    Workspace availability(HttpSession session,@PathVariable UUID job,@Valid @RequestBody Availability input) {
        return service.availability(current(session),job,input.open());
    }
    @PostMapping(value="/jobs/{job}/apply",consumes="application/json")
    Workspace apply(HttpSession session,@PathVariable UUID job) {
        return service.apply(current(session),job);
    }
    @PostMapping(value="/applications/{id}/stage",consumes="application/json")
    Workspace decide(HttpSession session,@PathVariable UUID id,@Valid @RequestBody Decision decision) {
        return service.decide(current(session),id,decision);
    }
}
