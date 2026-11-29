package com.chronos.core.user;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public class UserRepository {

    private final JdbcClient jdbc;

    public UserRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Every account starts with its Personal profile. */
    public long insert(String username, String passwordHash, String timezone) {
        return jdbc.sql("""
                        WITH u AS (
                            INSERT INTO app_user (username, password_hash, timezone)
                            VALUES (:username, :passwordHash, :timezone)
                            RETURNING id
                        ), p AS (
                            INSERT INTO profile (user_id, position, name) SELECT id, 1, 'Personal' FROM u
                        )
                        SELECT id FROM u
                        """)
                .param("username", username)
                .param("passwordHash", passwordHash)
                .param("timezone", timezone)
                .query(Long.class)
                .single();
    }

    public Optional<User> findById(long id) {
        return jdbc.sql("SELECT * FROM app_user WHERE id = :id").param("id", id).query(User.class).optional();
    }

    public Optional<User> findByUsername(String username) {
        return jdbc.sql("SELECT * FROM app_user WHERE username = :username")
                .param("username", username)
                .query(User.class)
                .optional();
    }

    public void updateTimezone(long id, String timezone) {
        jdbc.sql("UPDATE app_user SET timezone = :timezone WHERE id = :id")
                .param("id", id).param("timezone", timezone).update();
    }

    /** The streak rule of the Personal profile (older clients still send it on Me). */
    public void updateMaxYellows(long id, int maxYellows) {
        jdbc.sql("UPDATE profile SET max_yellows = :maxYellows WHERE user_id = :id AND position = 1")
                .param("id", id).param("maxYellows", maxYellows).update();
    }

    /** Keeps the first timestamp, so repeat calls change nothing. */
    public void markOnboarded(long id) {
        jdbc.sql("UPDATE app_user SET onboarded_at = now() WHERE id = :id AND onboarded_at IS NULL")
                .param("id", id).update();
    }

    public void updatePasswordHash(long id, String passwordHash) {
        jdbc.sql("UPDATE app_user SET password_hash = :hash WHERE id = :id")
                .param("id", id).param("hash", passwordHash).update();
    }
}
