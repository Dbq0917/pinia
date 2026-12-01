import { getCurrentScope, onScopeDispose } from 'vue'
import type { EffectScope } from 'vue'
import { _Method } from './types'

export const noop = () => {}

export interface Subscription<T extends _Method> {
  callback: T
  scope: EffectScope | undefined
}

export function addSubscription<T extends _Method>(
  subscriptions: Set<Subscription<T>>,
  callback: T,
  detached?: boolean,
  onCleanup: () => void = noop
) {
  const scope = getCurrentScope()

  // A callback can be subscribed from multiple scopes but should only be
  // registered once per scope.
  for (const subscription of subscriptions) {
    if (subscription.callback === callback && subscription.scope === scope) {
      return
    }
  }

  const subscription = { callback, scope }
  subscriptions.add(subscription)

  const removeSubscription = () => {
    const isDel = subscriptions.delete(subscription)
    isDel && onCleanup()
  }

  if (!detached && scope) {
    onScopeDispose(removeSubscription)
  }

  return removeSubscription
}

export function triggerSubscriptions<T extends _Method>(
  subscriptions: Iterable<T | Subscription<T>>,
  ...args: Parameters<T>
) {
  for (const subscription of subscriptions) {
    if (typeof subscription === 'function') {
      subscription(...args)
    } else {
      subscription.callback(...args)
    }
  }
}
