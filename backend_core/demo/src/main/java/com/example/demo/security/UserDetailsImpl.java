package com.example.demo.security;

import com.example.demo.model.Funcionario;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.Collections;

public class UserDetailsImpl implements UserDetails {
    private String id;
    private String email;
    private String password;
    private String rol;
    private Collection<? extends GrantedAuthority> authorities;

    public UserDetailsImpl(String id, String email, String password, String rol,
                           Collection<? extends GrantedAuthority> authorities) {
        this.id = id;
        this.email = email;
        this.password = password;
        this.rol = rol;
        this.authorities = authorities;
    }

    public static UserDetailsImpl build(Funcionario funcionario) {
        GrantedAuthority authority = new SimpleGrantedAuthority("ROLE_" + funcionario.getRol().toUpperCase());

        return new UserDetailsImpl(
                funcionario.getId(),
                funcionario.getEmail(),
                funcionario.getPassword(),
                funcionario.getRol(),
                Collections.singletonList(authority));
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return authorities;
    }

    public String getId() {
        return id;
    }

    public String getRol() {
        return rol;
    }

    @Override
    public String getPassword() {
        return password;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return true;
    }
}
