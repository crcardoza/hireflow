package dev.crcardoza.hireflow;

import java.net.*;
import java.net.http.*;
import java.util.concurrent.CompletableFuture;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
class WorkflowTest {
    @LocalServerPort int port;
    @Autowired JdbcTemplate db;
    private final JsonMapper json = JsonMapper.builder().build();
    private final HttpClient visitor = client();

    private HttpClient client() {
        return HttpClient.newBuilder().cookieHandler(new CookieManager(null, CookiePolicy.ACCEPT_ALL)).build();
    }

    private JsonNode request(HttpClient c, String path, String body, int expected) {
        try {
            var req = HttpRequest.newBuilder(URI.create("http://127.0.0.1:"+port+"/api/"+path));
            if(body!=null) req.header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofString(body));
            var res=c.send(req.build(), HttpResponse.BodyHandlers.ofString());
            assertThat(res.statusCode()).as(path+" "+res.body()).isEqualTo(expected);
            return json.readTree(res.body());
        } catch(Exception e) {throw new AssertionError(e);}
    }

    private JsonNode workspace() { return request(visitor,"workspace",null,200); }
    private JsonNode post(String path,String body,int expected) { return request(visitor,path,body,expected); }
    private JsonNode recruiter() {return post("role","{\"role\":\"RECRUITER\"}",200);}
    private String job(){
        return """
            {"title":"QA Engineer","city":"Cary","mode":"REMOTE","description":"Quality and automation testing","salary":102000}
            """;
    }

    @Test void visitorCannotManageJobsOrAccessAnothersWorkspace(){
        post("jobs",job(),401);
        assertThat(workspace().get("role").asString()).isEqualTo("CANDIDATE");
        post("jobs",job(),403);
        recruiter();
        var created=post("jobs",job(),200);
        String id=created.get("jobs").get(0).get("id").asString();
        var other=client();
        assertThat(request(other,"workspace",null,200).toString()).doesNotContain(id);
        request(other,"jobs/"+id+"/apply","{}",404);
        post("jobs/"+id+"/apply","{}",403);
        post("jobs",job().replace("QA Engineer"," "),400);
        post("jobs",job().replace("REMOTE","EMPTY"),400);
        post("jobs",job().replace("102000","-5"),400);
        post("role","{\"role\":\"ADMIN\"}",400);
    }

    @Test void interviewWorkflowGuardsTransitionsAndClosedJobs(){
        String id=workspace().get("jobs").get(0).get("id").asString();
        var row=post("jobs/"+id+"/apply","{}",200).get("applications").get(0);
        var path="applications/"+row.get("id").asString()+"/stage";
        post(path,"{\"stage\":\"SHORTLISTED\"}",403);
        recruiter();
        post(path,"{\"stage\":\"HIRED\"}",409);
        post(path,"{\"stage\":\"SHORTLISTED\"}",200);
        post(path,"{\"stage\":\"INTERVIEW\"}",400);
        post(path,"{\"stage\":\"INTERVIEW\",\"interviewAt\":\"2001-01-01T00:00:00Z\"}",400);
        post(path,"{\"stage\":\"INTERVIEW\",\"interviewAt\":\"2036-01-01T00:00:00Z\"}",200);
        post(path,"{\"stage\":\"HIRED\"}",200);
        post(path,"{\"stage\":\"REJECTED\"}",409);
        post("jobs/"+id+"/availability","{\"open\":false}",200);
        var closed=post("jobs",job(),200).get("jobs").get(0).get("id").asString();
        post("jobs/"+closed+"/availability","{\"open\":false}",200);
        var me=post("role","{\"role\":\"CANDIDATE\"}",200);
        assertThat(me.get("applications").size()).isEqualTo(1);
        assertThat(me.get("applications").get(0).get("stage").asString()).isEqualTo("HIRED");
        post("jobs/"+closed+"/apply","{}",409);
    }

    @Test void simultaneousSubmissionsAreIdempotent(){
        String path="jobs/"+workspace().get("jobs").get(0).get("id").asString()+"/apply";
        var first=CompletableFuture.runAsync(()->post(path,"{}",200));
        var second=CompletableFuture.runAsync(()->post(path,"{}",200));
        CompletableFuture.allOf(first,second).join();
        assertThat(workspace().get("applications").size()).isEqualTo(1);
    }
}
