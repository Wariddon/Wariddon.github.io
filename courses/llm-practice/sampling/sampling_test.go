package sampling

import (
	"math"
	"math/rand/v2"
	"testing"
)

func near(a, b float64) bool { return math.Abs(a-b) < 1e-3 }

// Next-token candidates after "ขอบคุณ": ["ครับ", "ค่ะ", "นะ", "มาก"]
var logits = []float64{2.0, 1.0, 0.1, -1.0}

func TestSoftmaxSumsToOne(t *testing.T) {
	for _, temp := range []float64{0.2, 0.7, 1, 1.5} {
		var sum float64
		for _, p := range Softmax(logits, temp) {
			sum += p
		}
		if !near(sum, 1) {
			t.Fatalf("T=%v sum=%v", temp, sum)
		}
	}
}

func TestTemperatureChangesConfidence(t *testing.T) {
	cold := Softmax(logits, 0.5)[0]
	normal := Softmax(logits, 1.0)[0]
	hot := Softmax(logits, 2.0)[0]
	if !(cold > normal && normal > hot) {
		t.Fatalf("top token prob should fall as T rises: %v %v %v", cold, normal, hot)
	}
	if !near(normal, 0.6381) {
		t.Fatalf("softmax at T=1: got %v", normal)
	}
}

func TestLargeLogitsDoNotOverflow(t *testing.T) {
	p := Softmax([]float64{1000, 999}, 1)
	if math.IsNaN(p[0]) || !near(p[0], 0.7311) {
		t.Fatalf("got %v", p)
	}
}

func TestTopPCutsTheTail(t *testing.T) {
	probs := []float64{0.5, 0.3, 0.15, 0.05}
	kept := TopP(probs, 0.8)
	if kept[2] != 0 || kept[3] != 0 {
		t.Fatalf("tail should be removed: %v", kept)
	}
	if !near(kept[0], 0.625) || !near(kept[1], 0.375) {
		t.Fatalf("should renormalise 0.5 and 0.3: %v", kept)
	}
}

func TestSampleFollowsProbabilities(t *testing.T) {
	rng := rand.New(rand.NewPCG(1, 2))
	probs := []float64{0.7, 0.2, 0.1}
	counts := make([]int, 3)
	for range 100_000 {
		counts[Sample(probs, rng)]++
	}
	if f := float64(counts[0]) / 100_000; math.Abs(f-0.7) > 0.01 {
		t.Fatalf("token 0 frequency %v", f)
	}
}
