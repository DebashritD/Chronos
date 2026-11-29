package com.chronos.core.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.session.web.http.CookieSerializer;
import org.springframework.session.web.http.DefaultCookieSerializer;

import java.time.Duration;

@Configuration
public class SessionConfig {

    @Bean
    CookieSerializer cookieSerializer(@Value("${chronos.cookie.secure:true}") boolean secure) {
        DefaultCookieSerializer serializer = new DefaultCookieSerializer();
        serializer.setCookieName("SESSION");
        serializer.setCookiePath("/");
        serializer.setUseHttpOnlyCookie(true);
        serializer.setUseSecureCookie(secure);
        serializer.setSameSite("Lax");
        // A persistent cookie: an installed app loses browser-session cookies whenever the OS closes it.
        // The server still ends a session after spring.session.timeout without use.
        serializer.setCookieMaxAge((int) Duration.ofDays(365).toSeconds());
        return serializer;
    }
}
