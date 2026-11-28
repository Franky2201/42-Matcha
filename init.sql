CREATE TYPE user_gender AS ENUM ('male', 'female');
CREATE TYPE user_preference AS ENUM ('all', 'male', 'female');

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(255) UNIQUE NOT NULL,
    lastname VARCHAR(100) NOT NULL,
    firstname VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255),
    is_verified BOOLEAN DEFAULT FALSE,
    age INT DEFAULT 18,
    gender user_gender,
    preference user_preference DEFAULT 'all',
    biography TEXT,
    fame_rating DECIMAL(5,2) DEFAULT 0.00,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    city VARCHAR(120),
    gdpr_consent BOOLEAN DEFAULT FALSE,
    gdpr_consent_at TIMESTAMP WITH TIME ZONE,
    location_consent BOOLEAN DEFAULT FALSE,
    last_connection TIMESTAMP WITH TIME ZONE,
    is_online BOOLEAN DEFAULT FALSE,
    oauth_42_id VARCHAR(255) UNIQUE,
    oauth_google_id VARCHAR(255) UNIQUE,
    tags TEXT[] DEFAULT '{}',
    photos TEXT[] DEFAULT '{}',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS profile_views (
    id SERIAL PRIMARY KEY,
    viewer_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    viewed_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (viewer_id, viewed_id)
);

CREATE TABLE IF NOT EXISTS profile_likes (
    id SERIAL PRIMARY KEY,
    liker_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    liked_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (liker_id, liked_id)
);

CREATE TABLE IF NOT EXISTS user_blocks (
    id SERIAL PRIMARY KEY,
    blocker_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    blocked_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (blocker_id, blocked_id)
);

CREATE TABLE IF NOT EXISTS user_reports (
    id SERIAL PRIMARY KEY,
    reporter_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reported_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (reporter_id, reported_id)
);

CREATE TABLE IF NOT EXISTS user_unlikes (
    id SERIAL PRIMARY KEY,
    unliker_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    unliked_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (unliker_id, unliked_id)
);

CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    actor_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(32) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    sender_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    receiver_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO users (email, username, lastname, firstname, password_hash, age)
VALUES (
    'juhanse@matcha.com',
    'juhanse',
    'Hanse',
    'Julien',
    '$2a$12$TCaK2eUoU3gHk3uZJ872..de0VXoYsaBevl5p7h0jJv/zTAnx8hGK',
    25
) ON CONFLICT (email) DO NOTHING;

INSERT INTO users (email, username, lastname, firstname, password_hash, age)
VALUES (
    'michel@matcha.com',
    'michel',
    'Michel',
    'Michel',
    '$2a$12$TCaK2eUoU3gHk3uZJ872..de0VXoYsaBevl5p7h0jJv/zTAnx8hGK',
    30
) ON CONFLICT (email) DO NOTHING;
