# AI-Powered Plagiarism Detection System

## Overview
DevLens now includes sophisticated AI plagiarism detection to identify copy-pasted or AI-generated answers. Users who submit generic, non-repository-specific answers will receive significantly lower scores.

## How It Works

### 1. Detection Criteria
The AI evaluator checks for these plagiarism indicators:

**Generic Content:**
- Answers lacking repository-specific context
- Responses that could apply to ANY codebase
- No mention of actual files, patterns, or code from the repository

**AI-Generated Patterns:**
- Overly perfect formatting typical of ChatGPT/AI tools
- Bullet points with no personal insights
- Textbook definitions without practical application
- Phrases like "here are some ways", "in general", "typically", "consider the following"

**Copy-Paste Signs:**
- Suspiciously comprehensive answers without specifics
- Generic best practices without adaptation to the repo
- Lack of personal reasoning or trade-off discussion

### 2. Scoring Impact

**Score Ranges:**
- **80-100**: Original, thoughtful answers with repository-specific insights ✅
- **60-79**: Good technical answers but somewhat generic ⚠️
- **40-59**: Basic understanding but lacks depth or specificity ⚠️
- **20-39**: Clear signs of copy-paste or AI-generated content ❌
- **0-19**: Blatant plagiarism, completely generic, or irrelevant ❌

**Verdict Threshold:**
- Final Score ≥ 70: **HUMAN VERIFIED** ✓
- Final Score < 70: **AI-PASTE DETECTED** ❌

### 3. What Happens When Plagiarism is Detected

**Low Reasoning Score (< 40):**
```
⚠️ PLAGIARISM DETECTED: [AI feedback about the answers] 
The answers appear to be copy-pasted from generic sources or 
AI-generated content without repository-specific insights.
```

**Moderate Suspicion (40-69):**
```
⚠️ [AI feedback] Answers lack sufficient specificity 
to the repository context.
```

### 4. API Response
The evaluation endpoint now returns:
```json
{
  "reasoning_score": 35,
  "final_score": 45.5,
  "verdict": "AI-PASTE DETECTED",
  "feedback": "⚠️ PLAGIARISM DETECTED: Answers are generic...",
  "plagiarism_detected": true
}
```

## Best Practices for Users

### ✅ DO:
- Reference specific files, modules, or patterns from the analyzed repository
- Explain trade-offs with context from the actual codebase
- Provide personalized insights based on the repository structure
- Mention specific technologies/frameworks used in the repo
- Discuss real-world implications for THIS codebase

### ❌ DON'T:
- Copy-paste from ChatGPT or other AI tools
- Give generic "best practices" without adaptation
- Use overly formatted bullet-point lists
- Provide textbook definitions without application
- Submit answers that could work for any repository

## Example Comparison

### ❌ Bad (Generic/Plagiarized):
```
Q: How would you improve testing in this repository?
A: Here are some ways to improve testing:
   - Use unit tests to test individual functions
   - Implement integration tests for end-to-end workflows
   - Use code coverage tools like Jest or Pytest
   - Follow TDD principles
   - Write tests before implementing features
```

### ✅ Good (Repository-Specific):
```
Q: How would you improve testing in this repository?
A: Looking at the codebase, I'd start with the data processing 
pipeline in /src/analysis.py since it handles critical metrics. 
I'd add pytest fixtures for the git parser since it's currently 
untested but central to the scoring logic. The React components 
could use React Testing Library, especially the ScoreBar component 
since it renders dynamic data. Given there's already error handling 
in place, I'd prioritize testing edge cases in groqClient.ts where 
API failures could break the flow.
```

## Technical Implementation

### Files Modified:
1. **`lib/groqClient.ts`** - Enhanced evaluation prompt with plagiarism detection
2. **`lib/scoring.ts`** - Added comments explaining verdict threshold
3. **`app/api/evaluate-answers/route.ts`** - Enhanced feedback with plagiarism warnings

### Key Functions:
- `evaluateAnswersWithGroq()` - Contains plagiarism detection logic
- `getVerdict()` - Determines if plagiarism detected based on final score
- `POST /api/evaluate-answers` - Returns plagiarism_detected flag

## Testing the System

Try these test cases:

**Test 1 - Generic Answer (Should Fail):**
Submit: "Use unit tests, integration tests, and follow best practices"
Expected: Reasoning score 20-35, AI-PASTE DETECTED

**Test 2 - Repository-Specific (Should Pass):**
Submit: "Based on the .py files, I'd add pytest for the git analyzer module..."
Expected: Reasoning score 70+, HUMAN VERIFIED

**Test 3 - ChatGPT Copy-Paste (Should Fail):**
Submit overly formatted markdown with bullet points
Expected: Reasoning score 15-30, AI-PASTE DETECTED

## Future Enhancements

Potential improvements:
- [ ] Similarity detection against common AI responses
- [ ] Check answer length patterns (too short or suspiciously long)
- [ ] Detect markdown formatting overuse
- [ ] Track typing speed/patterns (client-side)
- [ ] Cross-reference with Stack Overflow/GitHub
- [ ] Machine learning model for plagiarism confidence scoring

## Configuration

### Environment Variables:
- `GROQ_API_KEY` - Required for AI evaluation
- `GROQ_MODEL` - Optional, defaults to llama-3.3-70b-versatile

### Scoring Weights:
```typescript
finalScore = 
  evolutionScore * 0.4 + 
  architectureScore * 0.3 + 
  reasoningScore * 0.3
```

Plagiarism primarily affects the **reasoning score** (30% of final).

---

**Built with Groq AI** | DevLens v1
