package com.chronos.habit;

import com.chronos.habit.domain.Frequency;
import com.chronos.habit.domain.HabitStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public class HabitRepository {

    private final JdbcClient jdbc;

    public HabitRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public long insert(long userId, long profileId, String name, String minText, String targetText, Frequency frequency,
                       Integer intervalDays, LocalDate startDate, boolean yellowCap) {
        return jdbc.sql("""
                        INSERT INTO habit (user_id, profile_id, name, min_text, target_text, frequency, interval_days, start_date, yellow_cap)
                        VALUES (:userId, :profileId, :name, :minText, :targetText, :frequency, :intervalDays, :startDate, :yellowCap)
                        RETURNING id
                        """)
                .param("userId", userId)
                .param("profileId", profileId)
                .param("name", name)
                .param("minText", minText)
                .param("targetText", targetText)
                .param("frequency", frequency.name())
                .param("intervalDays", intervalDays)
                .param("yellowCap", yellowCap)
                .param("startDate", startDate)
                .query(Long.class)
                .single();
    }

    /** A habit that continues another's run: starts today with the old run carried over. */
    public long insertSuccessor(Habit old, Frequency frequency, Integer intervalDays, LocalDate startDate, int carriedRun, int carriedYellows) {
        return jdbc.sql("""
                        INSERT INTO habit (user_id, profile_id, name, min_text, target_text, frequency, interval_days, start_date,
                                           yellow_cap, carried_run, carried_yellows)
                        VALUES (:userId, :profileId, :name, :minText, :targetText, :frequency, :intervalDays, :startDate,
                                :yellowCap, :carriedRun, :carriedYellows)
                        RETURNING id
                        """)
                .param("userId", old.userId()).param("profileId", old.profileId())
                .param("name", old.name()).param("minText", old.minText()).param("targetText", old.targetText())
                .param("frequency", frequency.name()).param("intervalDays", intervalDays).param("startDate", startDate)
                .param("yellowCap", old.yellowCap()).param("carriedRun", carriedRun).param("carriedYellows", carriedYellows)
                .query(Long.class)
                .single();
    }

    public void updateCarry(long habitId, int carriedRun, int carriedYellows) {
        jdbc.sql("UPDATE habit SET carried_run = :run, carried_yellows = :yellows WHERE id = :id")
                .param("id", habitId).param("run", carriedRun).param("yellows", carriedYellows).update();
    }

    public void moveCheckIn(long fromHabitId, long toHabitId, LocalDate periodStart) {
        jdbc.sql("UPDATE check_in SET habit_id = :to WHERE habit_id = :from AND period_start = :periodStart")
                .param("from", fromHabitId).param("to", toHabitId).param("periodStart", periodStart).update();
    }

    /** Check-ins and pauses go with it (ON DELETE CASCADE). */
    public void delete(long habitId) {
        jdbc.sql("DELETE FROM habit WHERE id = :id").param("id", habitId).update();
    }

    public Optional<Habit> findOwned(long userId, long habitId) {
        return jdbc.sql("SELECT * FROM habit WHERE id = :id AND user_id = :userId")
                .param("id", habitId)
                .param("userId", userId)
                .query(Habit.class)
                .optional();
    }

    public List<Habit> findByProfile(long profileId, Collection<HabitStatus> statuses) {
        return jdbc.sql("SELECT * FROM habit WHERE profile_id = :profileId AND status IN (:statuses) ORDER BY id")
                .param("profileId", profileId)
                .param("statuses", statuses.stream().map(Enum::name).toList())
                .query(Habit.class)
                .list();
    }

    public void updateTexts(long habitId, String name, String minText, String targetText) {
        jdbc.sql("""
                        UPDATE habit SET name = :name, min_text = :minText, target_text = :targetText, updated_at = now()
                        WHERE id = :id
                        """)
                .param("id", habitId)
                .param("name", name)
                .param("minText", minText)
                .param("targetText", targetText)
                .update();
    }

    public void updateYellowCap(long habitId, boolean yellowCap) {
        jdbc.sql("UPDATE habit SET yellow_cap = :yellowCap, updated_at = now() WHERE id = :id")
                .param("id", habitId).param("yellowCap", yellowCap).update();
    }

    public void updateStatus(long habitId, HabitStatus status) {
        jdbc.sql("UPDATE habit SET status = :status, updated_at = now() WHERE id = :id")
                .param("id", habitId)
                .param("status", status.name())
                .update();
    }
}
