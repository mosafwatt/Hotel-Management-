import {Logger as WinstonLogger} from '../lib/logger';

export function Logger(scope: string) {
    return function (
        target: any,
        propertyKey: string,
    ) {
        target[propertyKey] = new WinstonLogger(scope);
    };
}