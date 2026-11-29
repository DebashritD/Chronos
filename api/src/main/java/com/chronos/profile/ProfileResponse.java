package com.chronos.profile;

public record ProfileResponse(long id, int position, String name, int maxYellows, boolean enabled) {

    public static ProfileResponse from(Profile p) {
        return new ProfileResponse(p.id(), p.position(), p.name(), p.maxYellows(), p.enabled());
    }
}
