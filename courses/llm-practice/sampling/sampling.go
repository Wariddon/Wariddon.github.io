// Package sampling shows the last step of every LLM generation step:
// turn the model's scores (logits) for each possible next token into
// probabilities, then pick one token.
//
// The model itself only produces logits. Temperature and top-p are not
// "inside" the model; they are applied here, on every generated token.
package sampling

import (
	"math"
	"math/rand/v2"
	"sort"
)

// Softmax converts logits into probabilities that sum to 1.
// Temperature divides the logits first:
//
//	T < 1  sharper: the top token gets even more of the probability
//	T = 1  the model's own distribution
//	T > 1  flatter: unlikely tokens get picked more often
//
// T must be > 0. Greedy decoding (always take the top token) is the T -> 0 limit;
// use Argmax for it instead of a tiny temperature.
func Softmax(logits []float64, temperature float64) []float64 {
	if temperature <= 0 {
		panic("temperature must be > 0; use Argmax for greedy decoding")
	}
	maxLogit := math.Inf(-1)
	for _, l := range logits {
		maxLogit = math.Max(maxLogit, l)
	}
	probs := make([]float64, len(logits))
	var sum float64
	for i, l := range logits {
		// Subtracting the max keeps exp() from overflowing; it does not change the result.
		probs[i] = math.Exp((l - maxLogit) / temperature)
		sum += probs[i]
	}
	for i := range probs {
		probs[i] /= sum
	}
	return probs
}

// Argmax returns the index of the largest value (greedy decoding).
func Argmax(values []float64) int {
	best := 0
	for i, v := range values {
		if v > values[best] {
			best = i
		}
	}
	return best
}

// TopP keeps the smallest set of most likely tokens whose probabilities add
// up to at least p, sets the rest to zero, and renormalises.
// p = 1 keeps everything. p = 0.9 cuts the long tail of unlikely tokens.
func TopP(probs []float64, p float64) []float64 {
	order := make([]int, len(probs))
	for i := range order {
		order[i] = i
	}
	sort.SliceStable(order, func(a, b int) bool { return probs[order[a]] > probs[order[b]] })

	kept := make([]float64, len(probs))
	var cumulative float64
	for _, i := range order {
		kept[i] = probs[i]
		cumulative += probs[i]
		if cumulative >= p {
			break
		}
	}
	var sum float64
	for _, v := range kept {
		sum += v
	}
	for i := range kept {
		kept[i] /= sum
	}
	return kept
}

// Sample draws one index from a probability distribution.
func Sample(probs []float64, rng *rand.Rand) int {
	r := rng.Float64()
	var cumulative float64
	for i, p := range probs {
		cumulative += p
		if r < cumulative {
			return i
		}
	}
	return len(probs) - 1 // guard against rounding
}
