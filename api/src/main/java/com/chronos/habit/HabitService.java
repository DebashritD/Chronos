package com.chronos.habit;

import com.chronos.core.error.ApiException;
import com.chronos.core.error.ErrorCode;
import com.chronos.core.user.UserService;
import com.chronos.habit.domain.Frequency;
import com.chronos.habit.domain.HabitStatus;
import com.chronos.profile.ProfileService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

@Service
public class HabitService {

    private final HabitRepository habits;
    private final PauseRepository pauses;
    private final UserService userService;
    private final ProfileService profiles;
    private final HabitTimelines timelines;

    public HabitService(HabitRepository habits, PauseRepository pauses, UserService userService, ProfileService profiles,
                        HabitTimelines timelines) {
        this.habits = habits;
        this.pauses = pauses;
        this.userService = userService;
        this.profiles = profiles;
        this.timelines = timelines;
    }

    public Habit requireOwned(long userId, long habitId) {
        return habits.findOwned(userId, habitId).orElseThrow(() -> ApiException.notFound("Habit"));
    }

    /** {@code profileId} null means Personal. */
    public List<Habit> list(long userId, Long profileId, HabitStatus status) {
        Set<HabitStatus> statuses = status == null ? EnumSet.of(HabitStatus.ACTIVE, HabitStatus.PAUSED) : Set.of(status);
        return habits.findByProfile(profiles.resolve(userId, profileId).id(), statuses);
    }

    @Transactional
    public Habit create(long userId, Long profileId, CreateHabitRequest request) {
        long profile = profiles.resolve(userId, profileId).id();
        LocalDate startDate = request.startDate() == null ? userService.today(userId) : request.startDate();
        Integer interval = request.intervalDays();
        checkInterval(request.frequency(), interval);
        long id = habits.insert(userId, profile, request.name().strip(), request.minText().strip(),
                request.targetText().strip(), request.frequency(), interval, startDate,
                request.yellowCap() == null || request.yellowCap());
        return requireOwned(userId, id);
    }

    @Transactional
    public Habit update(long userId, long habitId, UpdateHabitRequest request) {
        requireOwned(userId, habitId);
        habits.updateTexts(habitId, request.name().strip(), request.minText().strip(), request.targetText().strip());
        if (request.yellowCap() != null) {
            habits.updateYellowCap(habitId, request.yellowCap());
        }
        return requireOwned(userId, habitId);
    }

    @Transactional
    public Habit pause(long userId, long habitId) {
        Habit habit = requireOwned(userId, habitId);
        requireStatus(habit, HabitStatus.ACTIVE);
        pauses.open(habitId, userService.today(userId));
        habits.updateStatus(habitId, HabitStatus.PAUSED);
        return requireOwned(userId, habitId);
    }

    @Transactional
    public Habit resume(long userId, long habitId) {
        Habit habit = requireOwned(userId, habitId);
        requireStatus(habit, HabitStatus.PAUSED);
        closeOpenPause(userId, habitId);
        habits.updateStatus(habitId, HabitStatus.ACTIVE);
        return requireOwned(userId, habitId);
    }

    @Transactional
    public Habit archive(long userId, long habitId) {
        Habit habit = requireOwned(userId, habitId);
        if (habit.archived()) {
            throw invalidState(habit);
        }
        if (pauses.findOpen(habitId).isEmpty()) {
            pauses.open(habitId, userService.today(userId));
        }
        habits.updateStatus(habitId, HabitStatus.ARCHIVED);
        return requireOwned(userId, habitId);
    }

    @Transactional
    public Habit unarchive(long userId, long habitId) {
        Habit habit = requireOwned(userId, habitId);
        requireStatus(habit, HabitStatus.ARCHIVED);
        closeOpenPause(userId, habitId);
        habits.updateStatus(habitId, HabitStatus.ACTIVE);
        return requireOwned(userId, habitId);
    }

    /**
     * Archives the habit (history kept) and starts a copy today on the new schedule, carrying its run.
     * Today's mark moves to the copy first, so it isn't counted in the carried run and again on the copy.
     */
    @Transactional
    public Habit reschedule(long userId, long habitId, RescheduleRequest request) {
        Habit old = requireOwned(userId, habitId);
        requireStatus(old, HabitStatus.ACTIVE);
        checkInterval(request.frequency(), request.intervalDays());
        LocalDate today = userService.today(userId);
        long next = habits.insertSuccessor(old, request.frequency(), request.intervalDays(), today, 0, 0);
        habits.moveCheckIn(habitId, next, today);
        Integer limit = old.yellowCap() ? profiles.resolve(userId, old.profileId()).maxYellows() : null;
        var streak = timelines.load(List.of(old), today).get(habitId).streak(limit, old.carriedRun(), old.carriedYellows());
        habits.updateCarry(next, streak.current(), streak.current() == 0 ? 0 : streak.yellowRun());
        archive(userId, habitId);
        return requireOwned(userId, next);
    }

    /** Swaps a current habit with its neighbour in the profile's order; at either end nothing changes. */
    @Transactional
    public void move(long userId, long habitId, MoveHabitRequest.Direction direction) {
        Habit habit = requireOwned(userId, habitId);
        if (habit.archived()) {
            throw invalidState(habit);
        }
        habits.renumber(habit.profileId());
        List<Long> ids = habits.idsInOrder(habit.profileId(), EnumSet.of(HabitStatus.ACTIVE, HabitStatus.PAUSED));
        int neighbour = ids.indexOf(habitId) + (direction == MoveHabitRequest.Direction.UP ? -1 : 1);
        if (neighbour >= 0 && neighbour < ids.size()) {
            habits.swapPositions(habitId, ids.get(neighbour));
        }
    }

    /** Only an archived habit can be deleted, so it always takes two deliberate steps. */
    @Transactional
    public void delete(long userId, long habitId) {
        requireStatus(requireOwned(userId, habitId), HabitStatus.ARCHIVED);
        habits.delete(habitId);
    }

    private static void checkInterval(Frequency frequency, Integer interval) {
        if (frequency == Frequency.EVERY_N_DAYS) {
            if (interval == null || interval < 2 || interval > 365) {
                throw validation("intervalDays: must be between 2 and 365");
            }
        } else if (interval != null) {
            throw validation("intervalDays: only allowed for EVERY_N_DAYS");
        }
    }

    /** Ends the open pause yesterday, or drops it if it only started today. */
    private void closeOpenPause(long userId, long habitId) {
        LocalDate today = userService.today(userId);
        pauses.findOpen(habitId).ifPresent(pause -> {
            if (pause.fromDate().isBefore(today)) {
                pauses.close(pause.id(), today.minusDays(1));
            } else {
                pauses.delete(pause.id());
            }
        });
    }

    private static void requireStatus(Habit habit, HabitStatus expected) {
        if (habit.status() != expected) {
            throw invalidState(habit);
        }
    }

    private static ApiException invalidState(Habit habit) {
        return new ApiException(ErrorCode.INVALID_STATE, "Habit is " + habit.status());
    }

    private static ApiException validation(String message) {
        return new ApiException(ErrorCode.VALIDATION, message);
    }
}
