package com.chronos.profile;

import com.chronos.core.user.AppUserPrincipal;
import com.chronos.support.IntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.time.LocalDate;
import java.util.UUID;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ProfileIntegrationTest extends IntegrationTest {

    private AppUserPrincipal bob;

    @BeforeEach
    void setUp() {
        bob = createUser("bob");
    }

    @Test
    void newAccountHasOnlyPersonal() throws Exception {
        mvc.perform(get("/api/auth/me").with(as(bob)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profiles", hasSize(1)))
                .andExpect(jsonPath("$.profiles[0].position").value(1))
                .andExpect(jsonPath("$.profiles[0].name").value("Personal"))
                .andExpect(jsonPath("$.profiles[0].maxYellows").value(2))
                .andExpect(jsonPath("$.profiles[0].enabled").value(true));
    }

    @Test
    void enablesRenamesDisablesAndReenablesWork() throws Exception {
        long work = enableWork(bob);

        mvc.perform(json(patch("/api/profiles/{id}", work), bob, "{\"name\": \"  Office \", \"maxYellows\": 1}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Office"))
                .andExpect(jsonPath("$.maxYellows").value(1));

        mvc.perform(json(put("/api/profiles/work"), bob, "{\"enabled\": false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(false));
        mvc.perform(get("/api/auth/me").with(as(bob)))
                .andExpect(jsonPath("$.profiles", hasSize(2)))
                .andExpect(jsonPath("$.profiles[1].enabled").value(false));

        mvc.perform(json(put("/api/profiles/work"), bob, "{\"enabled\": true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(work))
                .andExpect(jsonPath("$.name").value("Office"))
                .andExpect(jsonPath("$.maxYellows").value(1));
    }

    @Test
    void rejectsBadNamesAndOtherUsersProfiles() throws Exception {
        long work = enableWork(bob);
        mvc.perform(json(patch("/api/profiles/{id}", work), bob, "{\"name\": \"   \"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(json(patch("/api/profiles/{id}", work), bob, "{\"name\": \"" + "x".repeat(25) + "\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(json(patch("/api/profiles/{id}", work), bob, "{\"maxYellows\": 8}"))
                .andExpect(status().isBadRequest());

        AppUserPrincipal eve = createUser("eve");
        mvc.perform(json(patch("/api/profiles/{id}", work), eve, "{\"name\": \"Mine\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void putMeMaxYellowsUpdatesPersonal() throws Exception {
        mvc.perform(json(put("/api/auth/me"), bob, "{\"maxYellows\": 3}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.maxYellows").value(3))
                .andExpect(jsonPath("$.profiles[0].maxYellows").value(3));
    }

    @Test
    void habitsTasksAndStatsStayInTheirProfile() throws Exception {
        long work = enableWork(bob);
        createHabit(bob, null, "Read");
        createHabit(bob, work, "Inbox zero");
        UUID home = UUID.randomUUID(), office = UUID.randomUUID();
        mvc.perform(json(put("/api/tasks/{id}", home), bob, "{\"text\": \"Groceries\"}")).andExpect(status().isOk());
        mvc.perform(json(put("/api/tasks/{id}?profile={p}", office, work), bob, "{\"text\": \"Send report\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profileId").value(work));

        mvc.perform(get("/api/habits").with(as(bob))).andExpect(jsonPath("$[*].name", contains("Read")));
        mvc.perform(get("/api/habits").param("profile", String.valueOf(work)).with(as(bob)))
                .andExpect(jsonPath("$[*].name", contains("Inbox zero")))
                .andExpect(jsonPath("$[0].profileId").value(work));
        mvc.perform(get("/api/tasks").with(as(bob))).andExpect(jsonPath("$[*].text", contains("Groceries")));
        mvc.perform(get("/api/tasks").param("profile", String.valueOf(work)).with(as(bob)))
                .andExpect(jsonPath("$[*].text", contains("Send report")));
        mvc.perform(get("/api/stats/week").param("profile", String.valueOf(work)).with(as(bob)))
                .andExpect(jsonPath("$.habits[*].name", contains("Inbox zero")));
        mvc.perform(get("/api/stats/month").param("profile", String.valueOf(work)).with(as(bob)))
                .andExpect(jsonPath("$.habits[*].name", contains("Inbox zero")));
        mvc.perform(get("/api/stats/streaks").with(as(bob))).andExpect(jsonPath("$[*].name", contains("Read")));
    }

    @Test
    void streakRuleIsPerProfile() throws Exception {
        long work = enableWork(bob);
        mvc.perform(json(patch("/api/profiles/{id}", work), bob, "{\"maxYellows\": 1}")).andExpect(status().isOk());
        long home = insertHabit(bob, "Read", "DAILY", null, LocalDate.of(2026, 11, 15));
        long office = insertHabit(bob, "Plan", "DAILY", null, LocalDate.of(2026, 11, 15));
        jdbc.sql("UPDATE habit SET profile_id = :p WHERE id = :id").param("p", work).param("id", office).update();
        for (long habit : new long[] {home, office}) {
            insertCheckIn(habit, LocalDate.of(2026, 11, 16), "YELLOW");
            insertCheckIn(habit, LocalDate.of(2026, 11, 17), "YELLOW");
        }

        mvc.perform(get("/api/stats/streaks").with(as(bob)))
                .andExpect(jsonPath("$[0].current").value(2))
                .andExpect(jsonPath("$[0].yellowLimit").value(2));
        mvc.perform(get("/api/stats/streaks").param("profile", String.valueOf(work)).with(as(bob)))
                .andExpect(jsonPath("$[0].current").value(1))
                .andExpect(jsonPath("$[0].yellowLimit").value(1));
    }

    @Test
    void anExistingTaskNeverMovesProfile() throws Exception {
        long work = enableWork(bob);
        UUID id = UUID.randomUUID();
        mvc.perform(json(put("/api/tasks/{id}", id), bob, "{\"text\": \"Groceries\"}")).andExpect(status().isOk());
        mvc.perform(json(put("/api/tasks/{id}?profile={p}", id, work), bob, "{\"text\": \"Groceries, milk\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profileId").value(not(work)));
        mvc.perform(get("/api/tasks").with(as(bob))).andExpect(jsonPath("$[*].text", contains("Groceries, milk")));
    }

    @Test
    void disabledOrOtherUsersProfileIsNotFound() throws Exception {
        long work = enableWork(bob);
        createHabit(bob, work, "Inbox zero");
        mvc.perform(json(put("/api/profiles/work"), bob, "{\"enabled\": false}")).andExpect(status().isOk());
        mvc.perform(get("/api/habits").param("profile", String.valueOf(work)).with(as(bob))).andExpect(status().isNotFound());
        mvc.perform(json(post("/api/habits?profile={p}", work), bob, habitJson("Late"))).andExpect(status().isNotFound());

        AppUserPrincipal eve = createUser("eve");
        mvc.perform(json(put("/api/profiles/work"), bob, "{\"enabled\": true}")).andExpect(status().isOk());
        mvc.perform(get("/api/tasks").param("profile", String.valueOf(work)).with(as(eve))).andExpect(status().isNotFound());
        mvc.perform(get("/api/stats/week").param("profile", String.valueOf(work)).with(as(eve))).andExpect(status().isNotFound());
    }

    private void createHabit(AppUserPrincipal who, Long profile, String name) throws Exception {
        String url = profile == null ? "/api/habits" : "/api/habits?profile=" + profile;
        mvc.perform(json(post(url), who, habitJson(name))).andExpect(status().isCreated());
    }

    private static String habitJson(String name) {
        return "{\"name\": \"" + name + "\", \"minText\": \"a\", \"targetText\": \"b\", \"frequency\": \"DAILY\"}";
    }

    private long enableWork(AppUserPrincipal who) throws Exception {
        String body = mvc.perform(json(put("/api/profiles/work"), who, "{\"enabled\": true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.position").value(2))
                .andExpect(jsonPath("$.name").value("Work"))
                .andExpect(jsonPath("$.enabled").value(true))
                .andReturn().getResponse().getContentAsString();
        return Long.parseLong(body.replaceAll(".*\"id\":(\\d+).*", "$1"));
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder req, AppUserPrincipal who, String body) {
        return req.with(as(who)).with(xsrf()).contentType(MediaType.APPLICATION_JSON).content(body);
    }
}
