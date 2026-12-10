// Package config อ่านค่าตั้งทั้งหมดจาก environment variable ที่เดียว
// (12-factor: โค้ดชุดเดียวกันรันได้ทั้ง dev/staging/prod แค่เปลี่ยน env)
package config

import (
	"errors"
	"os"
	"strconv"
	"time"
)

type Config struct {
	Addr         string        // ADDR: ที่อยู่ที่ API ฟัง ค่าเริ่มต้นฟังแค่ในเครื่อง (ให้ Nuxt เป็นตัวรับจากภายนอก)
	DatabaseURL  string        // DATABASE_URL: postgres://user:pass@host:port/db
	SeedPassword string        // SEED_PASSWORD: ถ้าตั้งและฐานข้อมูลว่าง จะสร้างบัญชีตัวอย่าง (ห้ามตั้งใน production)
	SessionTTL   time.Duration // SESSION_TTL: อายุ session เช่น 168h
	CookieSecure bool          // COOKIE_SECURE: true ใน production (ส่ง cookie เฉพาะ HTTPS)
}

func Load() (Config, error) {
	cfg := Config{
		Addr:         env("ADDR", "127.0.0.1:8088"),
		DatabaseURL:  os.Getenv("DATABASE_URL"),
		SeedPassword: os.Getenv("SEED_PASSWORD"),
		SessionTTL:   7 * 24 * time.Hour,
		CookieSecure: true,
	}
	if cfg.DatabaseURL == "" {
		return cfg, errors.New("DATABASE_URL is required")
	}
	if v := os.Getenv("SESSION_TTL"); v != "" {
		d, err := time.ParseDuration(v)
		if err != nil {
			return cfg, errors.New("SESSION_TTL: " + err.Error())
		}
		cfg.SessionTTL = d
	}
	if v := os.Getenv("COOKIE_SECURE"); v != "" {
		b, err := strconv.ParseBool(v)
		if err != nil {
			return cfg, errors.New("COOKIE_SECURE must be true or false")
		}
		cfg.CookieSecure = b
	}
	return cfg, nil
}

func env(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}
