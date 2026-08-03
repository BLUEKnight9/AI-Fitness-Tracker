package com.Manthan.user_service.Repository;

import com.Manthan.user_service.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository  extends JpaRepository<User, String> {
    boolean existsByEmail(String email);

    User findByEmail(String email);

    Boolean existsByKeycloakId(String userId);

    User findByKeycloakId(String userId);

}
