package dev.crcardoza.hireflow;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.Duration;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static dev.crcardoza.hireflow.Recruitment.*;
import static org.springframework.http.HttpStatus.*;

@Service
@Transactional
public class RecruitmentService {
    private final JdbcTemplate db;
    public RecruitmentService(JdbcTemplate db) { this.db=db; }

    @Scheduled(fixedDelay=60000)
    public void expire() {
        db.update("DELETE FROM hf_workspace WHERE expires_at<=?", System.currentTimeMillis());
    }

    public Workspace open(UUID id) {
        List<Role> found=lock(id);
        if(!found.isEmpty()) return snapshot(id,found.getFirst());
        db.update("INSERT INTO hf_workspace VALUES(?,?,?)",id,"CANDIDATE",
                Instant.now().plus(Duration.ofMinutes(30)).toEpochMilli());
        seed(id);
        return snapshot(id,Role.CANDIDATE);
    }

    private void seed(UUID id) {
        var design=insert(id,new JobDraft("Product Designer","Durham",Mode.HYBRID,
            "Prototype accessible tools with product managers and researchers.",106000),"design");
        var analyst=insert(id,new JobDraft("Data Analyst","Charlotte",Mode.ONSITE,
            "Turn operational data into decision-ready dashboards with SQL and Python.",92000),"data");
        var api=insert(id,new JobDraft("Java Developer","Cary",Mode.REMOTE,
            "Build Spring Boot APIs, improve PostgreSQL performance and mentor teammates.",126000),"java");
        var platform=insert(id,new JobDraft("Platform Engineer","Raleigh",Mode.HYBRID,
            "Design reliable deployment pipelines and improve observability across cloud services.",138000),"platform");
        register(id,design,"Devon Lane",Stage.APPLIED);
        register(id,analyst,"Sam Lee",Stage.SHORTLISTED);
        register(id,api,"Jamie Brooks",Stage.APPLIED);
        register(id,platform,"Morgan Hill",Stage.SHORTLISTED);
    }

    // Serialize writes per visitor, including duplicate submissions and simultaneous persona changes.
    private List<Role> lock(UUID id) {
        return db.query("SELECT persona FROM hf_workspace WHERE id=? AND expires_at>? FOR UPDATE",
                (rs,n)->Role.valueOf(rs.getString(1)),id,System.currentTimeMillis());
    }
    private void require(UUID id,Role required) {
        var current=lock(id);
        if(current.isEmpty()) throw new ResponseStatusException(UNAUTHORIZED);
        if(required!=null && current.getFirst()!=required) throw new ResponseStatusException(FORBIDDEN);
    }
    public Workspace switchRole(UUID id,Role role) {
        require(id,null);
        db.update("UPDATE hf_workspace SET persona=? WHERE id=?",role.name(),id);
        return snapshot(id,role);
    }

    private UUID insert(UUID id,JobDraft draft,String sampleKey) {
        UUID job=UUID.randomUUID();
        db.update("""
            INSERT INTO hf_job(workspace,id,title,city,arrangement,description,salary,sample_key)
            VALUES(?,?,?,?,?,?,?,?)
            """,id,job,draft.title().strip(),draft.city().strip(),draft.mode().name(),
                draft.description().strip(),draft.salary(),sampleKey);
        return job;
    }

    public Workspace publish(UUID id,JobDraft draft) {
        require(id,Role.RECRUITER);
        if(db.queryForObject("SELECT count(*) FROM hf_job WHERE workspace=?",Integer.class,id)>=40)
            throw new ResponseStatusException(TOO_MANY_REQUESTS);
        insert(id,draft,null);
        return snapshot(id,Role.RECRUITER);
    }

    public Workspace availability(UUID id,UUID job,boolean open) {
        require(id,Role.RECRUITER);
        if(db.update("UPDATE hf_job SET is_open=? WHERE workspace=? AND id=?",open,id,job)!=1)
            throw new ResponseStatusException(NOT_FOUND);
        return snapshot(id,Role.RECRUITER);
    }

    private void register(UUID id,UUID job,String applicant,Stage stage) {
        db.update("INSERT INTO hf_application(workspace,job,id,applicant,stage) VALUES(?,?,?,?,?)",
                id,job,UUID.randomUUID(),applicant,stage.name());
    }

    public Workspace apply(UUID id,UUID job) {
        require(id,Role.CANDIDATE);
        Workspace current=snapshot(id,Role.CANDIDATE);
        Job target=current.jobs().stream().filter(j->j.id().equals(job)).findFirst()
                .orElseThrow(()->new ResponseStatusException(NOT_FOUND));
        if(!target.open()) throw new ResponseStatusException(CONFLICT);
        if(current.applications().stream().anyMatch(a->a.job().equals(job))) return current;
        register(id,job,CANDIDATE,Stage.APPLIED);
        return snapshot(id,Role.CANDIDATE);
    }

    public Workspace decide(UUID id,UUID application,Decision decision) {
        require(id,Role.RECRUITER);
        var before=db.query("SELECT stage FROM hf_application WHERE workspace=? AND id=?",
                (rs,n)->Stage.valueOf(rs.getString(1)),id,application);
        if(before.isEmpty()) throw new ResponseStatusException(NOT_FOUND);
        decision.verify(before.getFirst(),Instant.now());
        db.update("""
             UPDATE hf_application SET stage=?, interview_at=?
             WHERE workspace=? AND id=?
             """,decision.stage().name(),
             decision.interviewAt()==null?null:decision.interviewAt().toEpochMilli(),id,application);
        return snapshot(id,Role.RECRUITER);
    }

    private Workspace snapshot(UUID id,Role role) {
        var jobs=db.query("SELECT * FROM hf_job WHERE workspace=? ORDER BY seq DESC",
                (rs,n)->new Job(rs.getObject("id",UUID.class),rs.getString("title"),rs.getString("city"),
                    Mode.valueOf(rs.getString("arrangement")),rs.getString("description"),
                    rs.getInt("salary"),rs.getBoolean("is_open"),rs.getString("sample_key")),id);
        var applications=db.query("""
                SELECT * FROM hf_application WHERE workspace=? AND (?='RECRUITER' OR applicant=?)
                ORDER BY seq DESC
                """,this::map,id,role.name(),CANDIDATE);
        return new Workspace(role,jobs,applications);
    }

    private Application map(ResultSet rs,int n) throws SQLException {
        Long time=rs.getObject("interview_at",Long.class);
        return new Application(rs.getObject("id",UUID.class),rs.getObject("job",UUID.class),
                rs.getString("applicant"),Stage.valueOf(rs.getString("stage")),
                time==null?null:Instant.ofEpochMilli(time));
    }
}
