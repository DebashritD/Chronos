package com.chronos.task;

import com.chronos.core.error.ApiException;
import com.chronos.core.error.ErrorCode;
import com.chronos.core.user.UserService;
import com.chronos.profile.ProfileService;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class TaskService {

    static final int HISTORY_DAYS = 30;

    private final TaskRepository tasks;
    private final UserService users;
    private final Clock clock;
    private final ProfileService profiles;

    public TaskService(TaskRepository tasks, UserService users, Clock clock, ProfileService profiles) {
        this.tasks = tasks;
        this.users = users;
        this.clock = clock;
        this.profiles = profiles;
    }

    /** {@code profileId} null means Personal. */
    public List<Task> list(long userId, Long profileId) {
        long profile = profiles.resolve(userId, profileId).id();
        LocalDate today = users.today(userId);
        purge(profile, today);
        return tasks.listFrom(profile, today);
    }

    /** Tasks done in the last {@value #HISTORY_DAYS} days, before today. */
    public List<Task> listDone(long userId, Long profileId) {
        long profile = profiles.resolve(userId, profileId).id();
        LocalDate today = users.today(userId);
        purge(profile, today);
        return tasks.listDone(profile, today.minusDays(HISTORY_DAYS), today);
    }

    // Cleared on read rather than by a job: the server sleeps when idle.
    private void purge(long profile, LocalDate today) {
        tasks.deleteDoneBefore(profile, today.minusDays(HISTORY_DAYS));
    }

    /** The profile only applies when the task is new. */
    public Task save(long userId, Long profileId, UUID id, TaskRequest body) {
        long profile = profiles.resolve(userId, profileId).id();
        // One day of slack: a phone ahead of the server's idea of the user's today.
        LocalDate latest = users.today(userId).plusDays(1);
        if (isAfter(body.scheduledOn(), latest) || isAfter(body.doneOn(), latest)) {
            throw new ApiException(ErrorCode.VALIDATION, "Dates can’t be in the future");
        }
        // The phone's own time keeps an offline add (or an Undo) in its place; never later than now.
        Instant now = clock.instant();
        Instant createdAt = body.createdAt() == null || body.createdAt().isAfter(now) ? now : body.createdAt();
        return tasks.upsert(id, userId, profile, body.text().strip(), body.scheduledOn(), body.doneOn(), createdAt, body.position())
                .orElseThrow(() -> ApiException.notFound("Task"));
    }

    public void delete(long userId, UUID id) {
        if (tasks.delete(id, userId) == 0 && tasks.exists(id)) {
            throw ApiException.notFound("Task");
        }
    }

    private static boolean isAfter(LocalDate date, LocalDate latest) {
        return date != null && date.isAfter(latest);
    }
}
