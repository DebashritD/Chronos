package com.chronos.profile;

import jakarta.validation.constraints.NotNull;

public record WorkProfileRequest(@NotNull Boolean enabled) {
}
