package com.chronos.profile;

import java.time.OffsetDateTime;

public record Profile(long id, long userId, int position, String name, int maxYellows, boolean enabled,
                      OffsetDateTime createdAt) {

    public static final int PERSONAL = 1;
    public static final int WORK = 2;
}
