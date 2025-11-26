import {EventEmitter} from 'events';

const emitter = new EventEmitter();

export function EventDispatcher() {
    return function (target: any, propertyKey: string) {
        target[propertyKey] = emitter;
    };
}
