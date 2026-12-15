package com.chronos.habit;

import jakarta.validation.constraints.NotNull;

public record MoveHabitRequest(@NotNull Direction direction) {

    public enum Direction { UP, DOWN }
}
