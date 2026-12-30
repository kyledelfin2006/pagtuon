package com.pagtuon;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

/** Keeps the package arrows of docs/architecture.md, section 1, which the compiler does not check. */
class PackageRulesTest {

    private static final Path ROOT = Path.of("src/main/java/com/pagtuon");

    /** What each package may use besides itself. */
    private static final Map<String, Set<String>> ALLOWED = Map.of(
            "common", Set.of(),
            "content", Set.of("common"),
            "progress", Set.of("content", "common"),
            "scenario", Set.of("progress", "content", "common"),
            "account", Set.of("common"));

    /** The only exception, and only for controllers: they need to know who is calling and how often. */
    private static final Set<String> OPEN_TO_CONTROLLERS =
            Set.of("account.security.CurrentUser", "account.security.AnswerLimiter");

    /** Finds imports and full names in the code, for example account.security.CurrentUser. */
    private static final Pattern REFERENCE = Pattern.compile("\\bcom\\.pagtuon\\.((\\w+)\\.[\\w.*]+)");

    @Test
    void everyPackageHasARule() throws IOException {
        try (Stream<Path> children = Files.list(ROOT)) {
            assertThat(children.filter(Files::isDirectory).map(child -> child.getFileName().toString()))
                    .containsExactlyInAnyOrderElementsOf(ALLOWED.keySet());
        }
    }

    @Test
    void packagesUseOnlyThoseTheyMayDependOn() throws IOException {
        List<String> forbidden = new ArrayList<>();
        for (Path file : javaFiles()) {
            Path place = ROOT.relativize(file);
            String from = place.getName(0).toString();
            boolean controller = place.getName(1).toString().equals("controller");
            Matcher reference = REFERENCE.matcher(Files.readString(file));
            while (reference.find()) {
                String to = reference.group(2);
                boolean allowed = to.equals(from) || ALLOWED.get(from).contains(to)
                        || controller && OPEN_TO_CONTROLLERS.contains(reference.group(1));
                if (!allowed) {
                    forbidden.add(place + " uses " + reference.group(1));
                }
            }
        }

        assertThat(forbidden).isEmpty();
    }

    /** Services use CurrentUser, so an arrow back from security would make the two depend on each other. */
    @Test
    void accountSecurityDoesNotUseServices() throws IOException {
        List<Path> users = new ArrayList<>();
        for (Path file : javaFiles()) {
            if (file.startsWith(ROOT.resolve("account/security"))
                    && Files.readString(file).contains("com.pagtuon.account.service.")) {
                users.add(file);
            }
        }

        assertThat(users).isEmpty();
    }

    /** Every class inside a feature package. PagtuonApplication, above them, belongs to none. */
    private static List<Path> javaFiles() throws IOException {
        try (Stream<Path> files = Files.walk(ROOT)) {
            return files.filter(file -> file.toString().endsWith(".java"))
                    .filter(file -> !file.getParent().equals(ROOT))
                    .collect(Collectors.toList());
        }
    }
}
