package com.chronos.task;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public class TaskRepository {

    private final JdbcClient jdbc;

    public TaskRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Empty when the id belongs to another user: the conflict update is skipped and nothing is returned.
     * {@code createdAt} and {@code profileId} are only written on insert, so an existing task never moves profile.
     */
    public Optional<Task> upsert(UUID id, long userId, long profileId, String text, LocalDate scheduledOn, LocalDate doneOn, Instant createdAt, Double position) {
        return jdbc.sql("""
                        INSERT INTO task (id, user_id, profile_id, text, scheduled_on, done_on, created_at, position)
                        VALUES (:id, :userId, :profileId, :text, :scheduledOn, :doneOn, :createdAt, :position)
                        ON CONFLICT (id) DO UPDATE
                          SET text = EXCLUDED.text, scheduled_on = EXCLUDED.scheduled_on, done_on = EXCLUDED.done_on, position = EXCLUDED.position
                          WHERE task.user_id = EXCLUDED.user_id
                        RETURNING *
                        """)
                .param("id", id).param("userId", userId).param("profileId", profileId).param("text", text)
                .param("scheduledOn", scheduledOn).param("doneOn", doneOn).param("position", position)
                .param("createdAt", OffsetDateTime.ofInstant(createdAt, ZoneOffset.UTC))
                .query(Task.class)
                .optional();
    }

    public List<Task> listFrom(long profileId, LocalDate today) {
        return jdbc.sql("""
                        SELECT * FROM task
                        WHERE profile_id = :profileId AND (done_on IS NULL OR done_on >= :today)
                        ORDER BY created_at, id
                        """)
                .param("profileId", profileId).param("today", today)
                .query(Task.class)
                .list();
    }

    /** Done on {@code from} up to the day before {@code today}; newest day first. */
    public List<Task> listDone(long profileId, LocalDate from, LocalDate today) {
        return jdbc.sql("""
                        SELECT * FROM task
                        WHERE profile_id = :profileId AND done_on >= :from AND done_on < :today
                        ORDER BY done_on DESC, created_at, id
                        """)
                .param("profileId", profileId).param("from", from).param("today", today)
                .query(Task.class)
                .list();
    }

    public int deleteDoneBefore(long profileId, LocalDate before) {
        return jdbc.sql("DELETE FROM task WHERE profile_id = :profileId AND done_on < :before")
                .param("profileId", profileId).param("before", before).update();
    }

    public int delete(UUID id, long userId) {
        return jdbc.sql("DELETE FROM task WHERE id = :id AND user_id = :userId").param("id", id).param("userId", userId).update();
    }

    public boolean exists(UUID id) {
        return jdbc.sql("SELECT EXISTS (SELECT 1 FROM task WHERE id = :id)").param("id", id).query(Boolean.class).single();
    }
}
