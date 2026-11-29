package com.chronos.profile;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Both fields are optional; a name is trimmed and must keep at least one visible character. */
public record UpdateProfileRequest(@Size(max = 40) @Pattern(regexp = "(?s).*\\S.*", message = "must not be blank") String name,
                                   @Min(1) @Max(7) Integer maxYellows) {
}
