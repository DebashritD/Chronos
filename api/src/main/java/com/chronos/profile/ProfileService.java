package com.chronos.profile;

import com.chronos.core.error.ApiException;
import com.chronos.core.error.ErrorCode;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProfileService {

    static final int MAX_NAME = 24;

    private final ProfileRepository profiles;

    public ProfileService(ProfileRepository profiles) {
        this.profiles = profiles;
    }

    public List<Profile> list(long userId) {
        return profiles.list(userId);
    }

    public Profile personal(long userId) {
        return profiles.findAt(userId, Profile.PERSONAL).orElseThrow(() -> ApiException.notFound("Profile"));
    }

    /** The profile a scoped call works in: Personal when none is given, otherwise one of the user's enabled profiles. */
    public Profile resolve(long userId, Long profileId) {
        if (profileId == null) {
            return personal(userId);
        }
        return profiles.findOwned(userId, profileId).filter(Profile::enabled)
                .orElseThrow(() -> ApiException.notFound("Profile"));
    }

    public Profile setWork(long userId, boolean enabled) {
        return profiles.setWork(userId, enabled);
    }

    @Transactional
    public Profile update(long userId, long id, UpdateProfileRequest request) {
        Profile profile = profiles.findOwned(userId, id).orElseThrow(() -> ApiException.notFound("Profile"));
        if (request.name() != null) {
            String name = request.name().strip();
            if (name.isEmpty() || name.length() > MAX_NAME) {
                throw new ApiException(ErrorCode.VALIDATION, "name: must be 1 to " + MAX_NAME + " characters");
            }
            profiles.updateName(id, name);
        }
        if (request.maxYellows() != null) {
            profiles.updateMaxYellows(id, request.maxYellows());
        }
        return profiles.findOwned(userId, profile.id()).orElseThrow();
    }
}
