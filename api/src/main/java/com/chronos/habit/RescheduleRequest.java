package com.chronos.habit;

import com.chronos.habit.domain.Frequency;
import jakarta.validation.constraints.NotNull;

public record RescheduleRequest(@NotNull Frequency frequency, Integer intervalDays) {
}
