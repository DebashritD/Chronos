package com.chronos.profile;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public class ProfileRepository {

    private final JdbcClient jdbc;

    public ProfileRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public List<Profile> list(long userId) {
        return jdbc.sql("SELECT * FROM profile WHERE user_id = :userId ORDER BY position")
                .param("userId", userId).query(Profile.class).list();
    }

    public Optional<Profile> findOwned(long userId, long id) {
        return jdbc.sql("SELECT * FROM profile WHERE id = :id AND user_id = :userId")
                .param("id", id).param("userId", userId).query(Profile.class).optional();
    }

    public Optional<Profile> findAt(long userId, int position) {
        return jdbc.sql("SELECT * FROM profile WHERE user_id = :userId AND position = :position")
                .param("userId", userId).param("position", position).query(Profile.class).optional();
    }

    /** Creates Work, or switches an existing one on or off; its habits and tasks are never touched. */
    public Profile setWork(long userId, boolean enabled) {
        return jdbc.sql("""
                        INSERT INTO profile (user_id, position, name, enabled) VALUES (:userId, 2, 'Work', :enabled)
                        ON CONFLICT (user_id, position) DO UPDATE SET enabled = EXCLUDED.enabled
                        RETURNING *
                        """)
                .param("userId", userId).param("enabled", enabled).query(Profile.class).single();
    }

    public void updateName(long id, String name) {
        jdbc.sql("UPDATE profile SET name = :name WHERE id = :id").param("id", id).param("name", name).update();
    }

    public void updateMaxYellows(long id, int maxYellows) {
        jdbc.sql("UPDATE profile SET max_yellows = :m WHERE id = :id").param("id", id).param("m", maxYellows).update();
    }
}
