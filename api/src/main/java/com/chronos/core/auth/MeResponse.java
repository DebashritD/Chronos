package com.chronos.core.auth;

import com.chronos.core.user.User;
import com.chronos.profile.Profile;
import com.chronos.profile.ProfileResponse;

import java.util.List;

/** {@code maxYellows} mirrors the Personal profile for clients that predate profiles. */
public record MeResponse(String username, String timezone, int maxYellows, boolean onboarded, List<ProfileResponse> profiles) {

    public static MeResponse from(User user, List<Profile> profiles) {
        int personalMax = profiles.stream().filter(p -> p.position() == Profile.PERSONAL).findFirst()
                .map(Profile::maxYellows).orElse(2);
        return new MeResponse(user.username(), user.timezone(), personalMax, user.onboardedAt() != null,
                profiles.stream().map(ProfileResponse::from).toList());
    }
}
