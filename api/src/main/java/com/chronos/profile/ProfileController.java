package com.chronos.profile;

import com.chronos.core.user.AppUserPrincipal;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/profiles")
public class ProfileController {

    private final ProfileService profiles;

    public ProfileController(ProfileService profiles) {
        this.profiles = profiles;
    }

    @PatchMapping("/{id}")
    public ProfileResponse update(@AuthenticationPrincipal AppUserPrincipal principal, @PathVariable long id,
                                  @Valid @RequestBody UpdateProfileRequest body) {
        return ProfileResponse.from(profiles.update(principal.id(), id, body));
    }

    @PutMapping("/work")
    public ProfileResponse work(@AuthenticationPrincipal AppUserPrincipal principal,
                                @Valid @RequestBody WorkProfileRequest body) {
        return ProfileResponse.from(profiles.setWork(principal.id(), body.enabled()));
    }
}
