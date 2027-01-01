package com.pagtuon.content.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.pagtuon.content.domain.Channel;
import com.pagtuon.content.domain.Lesson;
import com.pagtuon.content.domain.Message;
import com.pagtuon.content.domain.Scenario;
import java.nio.file.Path;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;

/** Loads the real content folder, so CI fails when a published file is broken. */
class RealContentTest {

    @Test
    void theRealContentIsValid() {
        ContentCatalog catalog = new ContentLoader().load(Path.of("..", "content"));

        Scenario first = catalog.scenarios().getFirst();
        assertThat(first.id()).isEqualTo("backend-001");
        assertThat(first.firstStepAfterLesson()).isEqualTo("spot");
        assertThat(first.messages()).extracting(Message::channel).containsOnly(Channel.GROUP);
        assertThat(catalog.markdown(catalog.lesson("http-status-codes"))).startsWith("# HTTP status codes");
    }

    @Test
    void easyScenariosComeFirstInEachModule() {
        ContentCatalog catalog = new ContentLoader().load(Path.of("..", "content"));

        assertThat(catalog.scenarios().stream().collect(Collectors.groupingBy(catalog::moduleOf)))
                .allSatisfy((module, scenarios) ->
                        assertThat(scenarios).extracting(Scenario::difficulty).as(module).isSorted());
    }

    @Test
    void theLessonsAreInTeachingOrder() {
        ContentCatalog catalog = new ContentLoader().load(Path.of("..", "content"));

        assertThat(catalog.lessons()).filteredOn(lesson -> lesson.module().equals("rest-apis"))
                .extracting(Lesson::id)
                .containsExactly("http-basics", "resource-oriented-design", "http-status-codes", "statelessness", "idempotency",
                        "lists-that-dont-blow-up", "errors-people-can-act-on", "whos-asking");
        assertThat(catalog.lessons()).filteredOn(lesson -> lesson.module().equals("databases"))
                .extracting(Lesson::id)
                .containsExactly("reading-the-right-rows", "joining-tables", "counting-and-summarizing",
                        "designing-your-tables", "changing-data-safely", "keeping-bad-data-out", "why-is-it-slow");
        assertThat(catalog.lessons()).filteredOn(lesson -> lesson.module().equals("testing"))
                .extracting(Lesson::id)
                .containsExactly("what-a-test-should-prove", "finding-the-cases-that-break",
                        "unit-integration-or-end-to-end", "fakes-and-mocks", "fixing-a-bug-so-it-stays-fixed",
                        "tests-that-fail-at-random");
        assertThat(catalog.lessons()).filteredOn(lesson -> lesson.module().equals("running-software"))
                .extracting(Lesson::id)
                .containsExactly("reading-logs", "logs-that-help", "settings-and-secrets",
                        "releasing-while-customers-use-it", "knowing-that-it-is-broken", "when-it-breaks");
        assertThat(catalog.lessons()).extracting(catalog::markdown)
                .allSatisfy(text -> assertThat(text).contains("## The essentials", "## References"));
    }
}
