import { urgencyOf } from '@/core';

export { urgencyOf };
/** Whether to show the emergency number and SOS before everything else. */
export const isUrgent = (text: string): boolean => urgencyOf(text) !== undefined;
