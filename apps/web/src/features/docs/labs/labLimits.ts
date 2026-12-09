import {Evaluator} from "@vladyslav005/tt-core";

// Size counts type annotations too, so typed lab terms need more room than the editor's default; the time limit keeps a runaway term in check.
export const createLabEvaluator = () => new Evaluator(5000, {maximumTermSize: 5000, timeLimitMs: 1000});
