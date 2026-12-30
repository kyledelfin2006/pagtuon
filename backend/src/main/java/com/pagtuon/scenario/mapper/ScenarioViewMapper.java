package com.pagtuon.scenario.mapper;

import com.pagtuon.content.domain.ChoiceStep;
import com.pagtuon.content.domain.Hint;
import com.pagtuon.content.domain.OrderStepsStep;
import com.pagtuon.content.domain.Scenario;
import com.pagtuon.content.domain.SpotBugStep;
import com.pagtuon.content.domain.Step;
import com.pagtuon.progress.domain.ScenarioStatus;
import com.pagtuon.progress.domain.XpRules;
import com.pagtuon.scenario.domain.HintUsage;
import com.pagtuon.scenario.dto.HintView;
import com.pagtuon.scenario.dto.ScenarioSummary;
import com.pagtuon.scenario.dto.ScenarioView;
import com.pagtuon.scenario.dto.StepView;
import com.pagtuon.scenario.dto.StepView.NextHint;
import com.pagtuon.scenario.dto.StepView.Option;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Random;

/** The only place where scenario content is turned into a response, and so the only place it could leak. */
public final class ScenarioViewMapper {

    private ScenarioViewMapper() {
    }

    /** One entry of the list, with the first message to show what the scenario is about. */
    public static ScenarioSummary summary(Scenario scenario, String module, ScenarioStatus status) {
        return new ScenarioSummary(scenario.id(), scenario.title(), module, scenario.skill(),
                scenario.difficulty(), scenario.xp(), status, scenario.messages().getFirst());
    }

    /**
     * The scenario screen. The messages and evidence hold nothing secret, so the content records are sent as they
     * are.
     *
     * @param stepId the user's current step
     * @param step   the view of that step, or null while the lesson's quick check still has to be passed
     * @param used   every hint the user has asked for in this scenario
     */
    public static ScenarioView scenario(
            Scenario scenario, ScenarioStatus status, String stepId, StepView step, List<HintUsage> used) {
        return new ScenarioView(
                scenario.id(), scenario.title(), scenario.skill(), scenario.xp(), status,
                scenario.messages(), scenario.evidence(),
                scenario.numberOf(stepId), scenario.steps().size(), step,
                step == null ? scenario.lessonId() : null,
                used.stream()
                        // Skips hints that were removed from the content after the user asked for them.
                        .filter(usage -> stillExists(scenario, usage))
                        .map(usage -> hint(scenario, usage))
                        .toList());
    }

    /**
     * Builds what the browser may see of a step: the question and its options, never the answer, the feedback or
     * the text of a hint.
     *
     * @param userId      used to give each user their own order of items
     * @param hintsUsed   how many hints of this step the user has already seen
     * @param replay      whether the scenario is already completed, which makes hints free
     * @param suggestHint whether the user has been wrong often enough to be offered help
     * @return the view of the step
     */
    public static StepView step(
            long userId, Scenario scenario, String stepId, int hintsUsed, boolean replay, boolean suggestHint) {
        // The content step, which holds the answers. It must not leave this method.
        Step step = scenario.steps().get(stepId);
        // Who to message for the next hint and what it costs.
        NextHint nextHint = nextHint(step, hintsUsed, replay);
        // No suggestion when there is no hint left to ask for.
        boolean suggest = suggestHint && nextHint != null;
        // Each type fills only its own list: choices, lines or items.
        return switch (step) {
            // Ids and text only; which one is correct and its feedback are left out.
            case ChoiceStep choice -> new StepView(stepId, "choice", step.question(),
                    choice.choices().stream().map(c -> new Option(c.id(), c.text())).toList(),
                    null, null, nextHint, suggest);
            // The code lines, without the number of the faulty one.
            case SpotBugStep spotBug -> new StepView(stepId, "spot_bug", step.question(),
                    null, spotBug.lines(), null, nextHint, suggest);
            // Shuffled with a seed made from user, scenario and step.
            case OrderStepsStep order -> new StepView(stepId, "order_steps", step.question(),
                    null, null, shuffled(order, Objects.hash(userId, scenario.id(), stepId)), nextHint, suggest);
        };
    }

    /**
     * The text of a hint the user has asked for. Check {@link #stillExists} first for stored usages.
     *
     * @param usage the record of the request, whose level counts from 1
     * @return the hint with what it cost
     */
    public static HintView hint(Scenario scenario, HintUsage usage) {
        Hint hint = scenario.steps().get(usage.stepId()).hints().get(usage.hintLevel() - 1);
        return new HintView(usage.stepId(), usage.hintLevel(), hint.from(), hint.text(), usage.cost());
    }

    /** False when the content was edited after the hint was revealed and the hint no longer exists. */
    private static boolean stillExists(Scenario scenario, HintUsage usage) {
        Step step = scenario.steps().get(usage.stepId());
        return step != null && step.hints().size() >= usage.hintLevel();
    }

    private static NextHint nextHint(Step step, int hintsUsed, boolean replay) {
        if (hintsUsed >= step.hints().size()) {
            return null;
        }
        int level = hintsUsed + 1;
        return new NextHint(level, step.hints().get(hintsUsed).from(), replay ? 0 : XpRules.hintCost(level));
    }

    /**
     * The same user always sees the same order, so items do not jump around when the page reloads. Sorting by
     * id first throws away the order in the file: the seed is guessable, and undoing the shuffle must not
     * reveal how the author listed the items.
     */
    private static List<Option> shuffled(OrderStepsStep step, long seed) {
        // Copy into a list that can be shuffled, starting from id order.
        List<Option> items = new ArrayList<>(step.items().stream()
                .sorted(Comparator.comparing(OrderStepsStep.Item::id))
                .map(item -> new Option(item.id(), item.text()))
                .toList());
        // The same seed gives the same order on every reload.
        Collections.shuffle(items, new Random(seed));
        return items;
    }
}
