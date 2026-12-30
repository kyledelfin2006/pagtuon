package com.pagtuon.content.domain;

import java.util.List;

/**
 * {@code goal} says in one sentence what the lesson is good for. It is shown before the quick check, so it must not give
 * an answer away. {@code body} is the name of the Markdown file in the same folder.
 */
public record Lesson(
        String id, String module, String title, String goal, Integer order, String body,
        List<QuizQuestion> quickCheck) {

    public Lesson {
        quickCheck = Lists.copy(quickCheck);
    }
}
