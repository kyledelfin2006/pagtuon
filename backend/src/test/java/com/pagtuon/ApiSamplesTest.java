package com.pagtuon;

import static org.assertj.core.api.Assertions.assertThat;

import com.pagtuon.ApiClient.Response;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/**
 * Keeps the web app's types equal to what the API really sends. This test writes real responses as typed
 * constants and compares them with frontend/src/api/samples.ts. The type check of the web app then refuses any that
 * do not fit frontend/src/api/types.ts.
 *
 * <p>After changing a response on purpose, run this test with {@code -Dsamples.update=true}, then fix types.ts until
 * {@code npm run build} passes.
 */
class ApiSamplesTest extends IntegrationTest {

    private static final Path FILE = Path.of("../frontend/src/api/samples.ts");
    private static final JsonMapper JSON = JsonMapper.shared();

    private final StringBuilder samples = new StringBuilder("""
            // Real responses of the API. Written by ApiSamplesTest in the backend: do not edit by hand.
            // Nothing imports this file. It exists so that the type check compares types.ts with the API.
            import type * as Api from './types'
            """);

    @Test
    void theWebAppKnowsEveryResponse() throws IOException {
        ApiClient learner = newClient().fetchCsrf();
        String email = newEmail();
        add("registered", "User", learner.post("/api/auth/register",
                Map.of("email", email, "password", PASSWORD, "displayName", "Learner")));
        add("loggedIn", "User", learner.post("/api/auth/login", Map.of("email", email, "password", PASSWORD)));
        learner.fetchCsrf();
        add("profile", "Profile", learner.get("/api/me"));
        add("track", "Track", learner.get("/api/tracks/backend"));

        add("choiceStep", "Scenario", learner.get("/api/scenarios/first"));
        add("hint", "Hint", learner.post("/api/scenarios/first/hints", Map.of("stepId", "pick", "level", 1)));
        add("wrongAnswer", "AnswerResult", answer(learner, "pick", "choiceId", "a"));
        add("rightAnswer", "AnswerResult", answer(learner, "pick", "choiceId", "b"));
        add("lessonRequired", "Scenario", learner.get("/api/scenarios/first"));

        add("lesson", "Lesson", learner.get("/api/lessons/first-lesson"));
        add("quizFailed", "QuizResult", quiz(learner, 0, 1));
        add("quizPassed", "QuizResult", quiz(learner, 1, 0));
        add("lessons", "LessonModule[]", learner.get("/api/lessons"));

        add("spotBugStep", "Scenario", learner.get("/api/scenarios/first"));
        answer(learner, "spot", "line", 2);
        add("orderStep", "Scenario", learner.get("/api/scenarios/first"));
        add("lastAnswer", "AnswerResult", answer(learner, "sort", "order", List.of("w", "x", "y", "z")));
        add("finished", "Scenario", learner.get("/api/scenarios/first"));
        add("progress", "Progress", learner.get("/api/me/progress"));

        if (Boolean.getBoolean("samples.update")) {
            Files.writeString(FILE, samples);
        }
        assertThat(FILE).exists();
        assertThat(samples.toString())
                .as("Responses changed. If that is intended, see the comment on this class.")
                .isEqualTo(Files.readString(FILE).replace("\r\n", "\n"));
    }

    private static Response answer(ApiClient learner, String stepId, String field, Object value) {
        return learner.post("/api/scenarios/first/answers", Map.of("stepId", stepId, field, value));
    }

    private static Response quiz(ApiClient learner, int first, int second) {
        return learner.post("/api/lessons/first-lesson/quiz", Map.of("answers", Map.of("q1", first, "q2", second)));
    }

    private void add(String name, String type, Response response) {
        assertThat(response.status()).as(name).isEqualTo(200);
        JsonNode body = response.json();
        makeRepeatable(body);
        samples.append("\nexport const ").append(name).append(": Api.").append(type).append(" = ")
                .append(JSON.writerWithDefaultPrettyPrinter().writeValueAsString(body).replace("\r\n", "\n")
                        // Content files have Windows line endings in a Windows checkout.
                        .replace("\\r\\n", "\\n"))
                .append('\n');
    }

    /** Replaces what differs in every run: user ids, emails, dates, and the order of shuffled items. */
    private static void makeRepeatable(JsonNode node) {
        if (node instanceof ObjectNode object) {
            if (object.path("id").isNumber()) {
                object.put("id", 1);
            }
            if (object.has("email")) {
                object.put("email", "learner@example.com");
            }
            for (String date : List.of("createdAt", "completedAt")) {
                if (object.has(date)) {
                    Instant.parse(object.get(date).asString());
                    object.put(date, "2026-01-01T00:00:00Z");
                }
            }
            if (object.get("items") instanceof ArrayNode items) {
                List<JsonNode> sorted = new ArrayList<>();
                items.forEach(sorted::add);
                sorted.sort(Comparator.comparing(item -> item.get("id").asString()));
                items.removeAll();
                items.addAll(sorted);
            }
        }
        node.forEach(ApiSamplesTest::makeRepeatable);
    }
}
