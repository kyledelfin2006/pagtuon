package com.pagtuon.scenario.controller;

import com.pagtuon.account.security.CurrentUser;
import com.pagtuon.scenario.dto.TrackView;
import com.pagtuon.scenario.service.ScenarioService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** The list of scenarios in a track. */
@RestController
class TrackController {

    private final ScenarioService scenarios;

    TrackController(ScenarioService scenarios) {
        this.scenarios = scenarios;
    }

    /** {@code GET /api/tracks/backend}: every scenario in file order, marked locked, open or done. */
    @GetMapping("/api/tracks/backend")
    TrackView backend(@AuthenticationPrincipal CurrentUser user) {
        return scenarios.track(user.id());
    }
}
