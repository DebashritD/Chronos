package com.chronos.task;

import com.chronos.core.user.AppUserPrincipal;
import com.chronos.support.IntegrationTest;
import com.chronos.support.TestcontainersConfig;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class TaskIntegrationTest extends IntegrationTest {

    private AppUserPrincipal bob;

    @BeforeEach
    void setUp() {
        bob = createUser("bob");
    }

    @Test
    void createsThenReplacesATaskAndARepeatIsHarmless() throws Exception {
        UUID id = UUID.randomUUID();
        mvc.perform(save(bob, id, "{\"text\": \"  Call the plumber  \", \"scheduledOn\": \"2026-11-18\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.text").value("Call the plumber"))
                .andExpect(jsonPath("$.scheduledOn").value("2026-11-18"))
                .andExpect(jsonPath("$.doneOn").doesNotExist());

        String done = "{\"text\": \"Call the plumber\", \"scheduledOn\": \"2026-11-18\", \"doneOn\": \"2026-11-18\"}";
        mvc.perform(save(bob, id, done)).andExpect(status().isOk()).andExpect(jsonPath("$.doneOn").value("2026-11-18"));
        mvc.perform(save(bob, id, done)).andExpect(status().isOk());

        assertThat(count()).isEqualTo(1);
    }

    @Test
    void listsOpenLaterAndDoneTodayButNotDoneBefore() throws Exception {
        UUID open = UUID.randomUUID(), later = UUID.randomUUID(), doneToday = UUID.randomUUID(), doneYesterday = UUID.randomUUID();
        mvc.perform(save(bob, open, "{\"text\": \"Open\", \"scheduledOn\": \"2026-11-15\", \"createdAt\": \"2026-11-15T04:00:00Z\"}"))
                .andExpect(status().isOk());
        mvc.perform(save(bob, later, "{\"text\": \"Later\", \"createdAt\": \"2026-11-16T04:00:00Z\"}")).andExpect(status().isOk());
        mvc.perform(save(bob, doneToday, "{\"text\": \"Today\", \"scheduledOn\": \"2026-11-18\", \"doneOn\": \"2026-11-18\"}"))
                .andExpect(status().isOk());
        mvc.perform(save(bob, doneYesterday, "{\"text\": \"Old\", \"scheduledOn\": \"2026-11-17\", \"doneOn\": \"2026-11-17\"}"))
                .andExpect(status().isOk());

        mvc.perform(get("/api/tasks").with(as(bob)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[*].text", contains("Open", "Later", "Today")));
    }

    @Test
    void historyListsTheLast30DaysBeforeTodayNewestFirst() throws Exception {
        saveDone(bob, "Today", "2026-11-18", "2026-11-18T04:00:00Z");
        saveDone(bob, "Yesterday early", "2026-11-17", "2026-11-17T01:00:00Z");
        saveDone(bob, "Yesterday late", "2026-11-17", "2026-11-17T09:00:00Z");
        saveDone(bob, "Oldest kept", "2026-10-19", "2026-10-19T04:00:00Z");
        saveDone(createUser("alice"), "Hers", "2026-11-16", "2026-11-16T04:00:00Z");
        mvc.perform(save(bob, UUID.randomUUID(), "{\"text\": \"Open\", \"scheduledOn\": \"2026-11-10\"}")).andExpect(status().isOk());

        mvc.perform(get("/api/tasks/done").with(as(bob)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].text", contains("Yesterday early", "Yesterday late", "Oldest kept")));
    }

    @Test
    void doneTasksOlderThan30DaysAreClearedWhenTasksAreListed() throws Exception {
        saveDone(bob, "Too old", "2026-10-18", "2026-10-18T04:00:00Z");
        saveDone(bob, "Kept", "2026-10-19", "2026-10-19T04:00:00Z");
        mvc.perform(save(bob, UUID.randomUUID(), "{\"text\": \"Old but open\", \"scheduledOn\": \"2026-09-01\"}")).andExpect(status().isOk());

        mvc.perform(get("/api/tasks").with(as(bob))).andExpect(status().isOk());

        assertThat(jdbc.sql("SELECT text FROM task ORDER BY text").query(String.class).list()).containsExactly("Kept", "Old but open");
    }

    @Test
    void savesAndClearsAPosition() throws Exception {
        UUID id = UUID.randomUUID();
        mvc.perform(save(bob, id, "{\"text\": \"Ranked\", \"position\": 1.5}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.position").value(1.5));
        mvc.perform(save(bob, id, "{\"text\": \"Ranked\", \"position\": -2000.25}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.position").value(-2000.25));
        mvc.perform(get("/api/tasks").with(as(bob))).andExpect(jsonPath("$[0].position").value(-2000.25));
        mvc.perform(save(bob, id, "{\"text\": \"Ranked\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.position").doesNotExist());
    }

    @Test
    void keepsThePhonesCreatedAtAndNeverChangesIt() throws Exception {
        UUID id = UUID.randomUUID();
        mvc.perform(save(bob, id, "{\"text\": \"Offline\", \"createdAt\": \"2026-11-16T04:00:00Z\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.createdAt").value("2026-11-16T04:00:00Z"));
        mvc.perform(save(bob, id, "{\"text\": \"Offline\", \"createdAt\": \"2026-11-17T04:00:00Z\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.createdAt").value("2026-11-16T04:00:00Z"));
        assertThat(createdAt(id)).isEqualTo(Instant.parse("2026-11-16T04:00:00Z"));
    }

    @Test
    void aFutureCreatedAtIsClampedToNow() throws Exception {
        UUID id = UUID.randomUUID();
        mvc.perform(save(bob, id, "{\"text\": \"Ahead\", \"createdAt\": \"2026-11-19T04:00:00Z\"}")).andExpect(status().isOk());
        assertThat(createdAt(id)).isEqualTo(TestcontainersConfig.NOW);
    }

    @Test
    void doneTasksClearAtTheUsersMidnightNotUtcs() throws Exception {
        // 06:30Z on 2026-11-18 is 19:30 on 2026-11-17 in Pago Pago (UTC−11), so the user's today is still the 17th.
        users.updateTimezone(bob.id(), "Pacific/Pago_Pago");
        UUID doneToday = UUID.randomUUID(), doneBefore = UUID.randomUUID();
        mvc.perform(save(bob, doneToday, "{\"text\": \"Local today\", \"doneOn\": \"2026-11-17\"}")).andExpect(status().isOk());
        mvc.perform(save(bob, doneBefore, "{\"text\": \"Local yesterday\", \"doneOn\": \"2026-11-16\"}")).andExpect(status().isOk());

        mvc.perform(get("/api/tasks").with(as(bob)))
                .andExpect(jsonPath("$[*].text", contains("Local today")));
    }

    @Test
    void validatesTextAndDates() throws Exception {
        UUID id = UUID.randomUUID();
        mvc.perform(save(bob, id, "{\"text\": \"   \"}")).andExpect(status().isBadRequest());
        mvc.perform(save(bob, id, "{\"text\": \"" + "x".repeat(201) + "\"}")).andExpect(status().isBadRequest());
        mvc.perform(save(bob, id, "{\"text\": \"Ok\", \"scheduledOn\": \"2026-11-20\"}")).andExpect(status().isBadRequest());
        mvc.perform(save(bob, id, "{\"text\": \"Ok\", \"doneOn\": \"2026-11-20\"}")).andExpect(status().isBadRequest());
        mvc.perform(save(bob, id, "{\"text\": \"Ok\", \"scheduledOn\": \"2026-11-19\"}")).andExpect(status().isOk());
        assertThat(count()).isEqualTo(1);
    }

    @Test
    void deletesAndAMissingTaskIsAlreadyGone() throws Exception {
        UUID id = UUID.randomUUID();
        mvc.perform(save(bob, id, "{\"text\": \"Gone\"}")).andExpect(status().isOk());

        mvc.perform(delete("/api/tasks/{id}", id).with(as(bob)).with(xsrf())).andExpect(status().isNoContent());
        mvc.perform(delete("/api/tasks/{id}", id).with(as(bob)).with(xsrf())).andExpect(status().isNoContent());
        assertThat(count()).isZero();
    }

    @Test
    void someoneElsesTaskIsNotFound() throws Exception {
        AppUserPrincipal alice = createUser("alice");
        UUID hers = UUID.randomUUID();
        mvc.perform(save(alice, hers, "{\"text\": \"Hers\"}")).andExpect(status().isOk());

        mvc.perform(save(bob, hers, "{\"text\": \"Mine now\"}")).andExpect(status().isNotFound());
        mvc.perform(delete("/api/tasks/{id}", hers).with(as(bob)).with(xsrf())).andExpect(status().isNotFound());
        mvc.perform(get("/api/tasks").with(as(bob))).andExpect(jsonPath("$", hasSize(0)));
        assertThat(jdbc.sql("SELECT text FROM task").query(String.class).single()).isEqualTo("Hers");
    }

    private MockHttpServletRequestBuilder save(AppUserPrincipal who, UUID id, String json) {
        return put("/api/tasks/{id}", id).with(as(who)).with(xsrf()).contentType(MediaType.APPLICATION_JSON).content(json);
    }

    private void saveDone(AppUserPrincipal who, String text, String doneOn, String createdAt) throws Exception {
        String json = "{\"text\": \"%s\", \"scheduledOn\": \"%s\", \"doneOn\": \"%s\", \"createdAt\": \"%s\"}".formatted(text, doneOn, doneOn, createdAt);
        mvc.perform(save(who, UUID.randomUUID(), json)).andExpect(status().isOk());
    }

    private Instant createdAt(UUID id) {
        return jdbc.sql("SELECT created_at FROM task WHERE id = :id").param("id", id).query(OffsetDateTime.class).single().toInstant();
    }

    private long count() {
        return jdbc.sql("SELECT count(*) FROM task").query(Long.class).single();
    }
}
