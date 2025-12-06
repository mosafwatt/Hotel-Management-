import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Observable } from 'rxjs';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest();

    // Log for debugging
    console.log('Authorization Header:', request.headers.authorization);
    console.log('Request Headers:', request.headers);

    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();

    // Debug logging
    console.log('Auth Debug:', {
      err,
      user,
      info,
      path: request.path,
      method: request.method,
      headers: request.headers
    });

    if (err || !user) {
      console.log('Authentication failed:', info?.message || err?.message);

      // Check if this is a Swagger request
      const userAgent = request.headers['user-agent'] || '';
      const referer = request.headers['referer'] || '';
      const isSwaggerRequest = referer.includes('/api/docs') || userAgent.includes('Swagger');

      if (isSwaggerRequest) {
        console.log('Swagger request detected - showing detailed error');
      }

      throw new UnauthorizedException('Authentication failed. Please log in.');
    }
    return user;
  }
}