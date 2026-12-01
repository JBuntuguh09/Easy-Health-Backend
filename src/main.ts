import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ActivityLogService } from './activity-log/activity-log.service';
import { ActivityLogInterceptor } from './activity-log/activity-logs.interceptor';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bodyParser from 'body-parser';
import { initializeDatabase } from './common/database-init';

async function bootstrap() {
  await initializeDatabase();
  const app = await NestFactory.create(AppModule);

  const cfg = app.get(ConfigService);
  const nodeEnv = cfg.get<string>('NODE_ENV') ?? 'development';

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: false,
      forbidNonWhitelisted: false,
      transform: true,
    }),
  );
  app.use(bodyParser.json({ limit: '50mb' }));
  app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));

  // ✅ Global response interceptor
  app.useGlobalInterceptors(new ResponseInterceptor());

  app.enableCors({
    origin: '*',
    methods: 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
  });

  // app.enableCors({
  //   origin: [
  //     "https://hohoe.test.smartcitygh.com",
  //     "https://dev.rev-collect.smartcitygh.com",
  //     "https://hohoe.smartcitygh.com",
  //     "https://api.staging.rev-collect.smartcitygh.com",

  //     "*"
  //   ],
  //   methods: "GET,POST,PUT,PATCH,DELETE,OPTIONS"
  // });

  const logService = app.get(ActivityLogService);
  app.useGlobalInterceptors(new ActivityLogInterceptor(logService));

  const config = new DocumentBuilder()
    .setTitle('Easy Health')
    .setDescription('API to support Road wise app')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        in: 'header',
      },
      'access-token',
    )
    .addTag('exits')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document);

  console.log('NODE_ENV', nodeEnv);
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
