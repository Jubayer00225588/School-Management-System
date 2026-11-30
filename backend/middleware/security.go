package middleware

import (
	"net/http"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

type clientRecord struct {
	count    int
	lastSeen time.Time
}

var (
	clients = make(map[string]*clientRecord)
	mu      sync.Mutex
)

// RateLimiterMiddleware - IP প্রতি মিনিটে সর্বোচ্চ ১০০টি রিকোয়েস্ট অনুমোদন করে
func RateLimiterMiddleware(maxRequests int, window time.Duration) gin.HandlerFunc {
	return func(c *gin.Context) {
		ip := c.ClientIP()

		mu.Lock()
		record, exists := clients[ip]
		if !exists || time.Since(record.lastSeen) > window {
			clients[ip] = &clientRecord{count: 1, lastSeen: time.Now()}
			mu.Unlock()
			c.Next()
			return
		}

		if record.count >= maxRequests {
			mu.Unlock()
			c.AbortWithStatusJSON(http.StatusTooManyRequests, gin.H{
				"success": false,
				"message": "Rate limit exceeded. Please wait before making more requests.",
			})
			return
		}

		record.count++
		mu.Unlock()
		c.Next()
	}
}

// SecurityHeadersMiddleware - XSS, Clickjacking, MIME sniffing প্রতিরোধে
func SecurityHeadersMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Writer.Header().Set("X-Content-Type-Options", "nosniff")
		c.Writer.Header().Set("X-Frame-Options", "DENY")
		c.Writer.Header().Set("X-XSS-Protection", "1; mode=block")
		c.Writer.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")
		c.Next()
	}
}