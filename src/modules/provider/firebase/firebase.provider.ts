import { Injectable, Logger } from '@nestjs/common';
import * as admin from 'firebase-admin';
import * as path from 'path';
import * as fs from 'fs';
import axios from 'axios';
import { Setting } from 'src/entities/setting.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

const { google } = require('googleapis');
// Or for authentication:
const { GoogleAuth } = require('google-auth-library');

@Injectable()
export class FirebaseProvider {
  private readonly logger = new Logger(FirebaseProvider.name);

  constructor(
    @InjectRepository(Setting)
   
    private readonly settingRepository: Repository<Setting>,
  ) {
    this.initializeFirebase();
  }

  private initializeFirebase() {
    try {
        console.log(path.resolve(__dirname,"../../../../src/config/firebase-service-account.json"),"_____________________________dir name is here");

      // 🔹 Resolve file path dynamically
         const serviceAccountPath = path.resolve(__dirname,"../../../../src/config/firebase-service-account.json");
      if (!fs.existsSync(serviceAccountPath)) {
        throw new Error(`Firebase config file not found: ${serviceAccountPath}`);
      }

      const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

      // 🔹 Initialize Firebase Admin SDK
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });

      this.logger.log('✅ Firebase initialized successfully from JSON file');
    } catch (error) {
      this.logger.error('🔥 Firebase initialization failed', error.stack || error);
      throw error;
    }
  }

   async sendNotification(
    request: any,
    notificationData: Record<string, any>,
    action?: string,
    previousValues: Record<string, any> = {},
  ) {
    try {
      let topicField = '';
      let notificationTopic = '';

      // 🔹 Fetch relevant app settings
      const settingsArray = await this.settingRepository.find({
        where: [
          { name: 'android_version' },
          { name: 'ios_version' },
          { name: 'force_update_android' },
          { name: 'force_update_ios' },
        ],
      });

      const settings = Object.fromEntries(
        settingsArray
          .filter((s) => s.name !== undefined && s.name !== null)
          .map((s) => [s.name as string, s.value]),
      );

      const androidVersionDB = settings['android_version'] ?? null;
      const iosVersionDB = settings['ios_version'] ?? null;
      const forceUpdateAndroidDB = settings['force_update_android'] ?? null;
      const forceUpdateIosDB = settings['force_update_ios'] ?? null;

      // 🔹 Compare previous vs current values
      const androidVersionUpdate =
        previousValues?.android_version === androidVersionDB ? 0 : 1;
      const iosVersionUpdate =
        previousValues?.ios_version === iosVersionDB ? 0 : 1;
      const forceUpdateAndroid =
        previousValues?.force_update_android === forceUpdateAndroidDB ? 0 : 1;
      const forceUpdateIos =
        previousValues?.force_update_ios === forceUpdateIosDB ? 0 : 1;

      // 🔹 Determine topic or token
      switch (action) {
        case 'app-setting':
          const appUrl = process.env.APP_URL;
          if (!appUrl) {
            this.logger.error('APP_URL environment variable is not set');
            return;
          }
          notificationTopic = new URL(appUrl).hostname;
          topicField = 'topic';
          break;

        default:
          const fcm =
            request?.created_by?.fcm_token ||
            request?.fcm_token ||
            null;

          if (!fcm) {
            this.logger.error('User does not have a device token');
            return;
          }

          notificationTopic = fcm;
          topicField = 'token';
          break;
      }

      // 🔹 Build title and description
      let title = '';
      let description = '';

      switch (action) {
        case 'app-setting':
          title = 'Notice';
          if (
            notificationData?.maintainance_mode === 1 &&
            !androidVersionUpdate &&
            !iosVersionUpdate &&
            !forceUpdateAndroid &&
            !forceUpdateIos
          ) {
            description = 'App is under Maintenance mode';
          } else if (
            notificationData?.maintainance_mode === 0 &&
            !androidVersionUpdate &&
            !iosVersionUpdate &&
            !forceUpdateAndroid &&
            !forceUpdateIos
          ) {
            description = 'App is no longer in Maintenance mode and is now live';
          } else {
            description = 'New update available. Please update your app';
          }
          break;

        case 'summary':
        case 'map-summary':
          title = 'Clinical Note Generated';
          description = `The Clinical Note for ${request?.patient_name} has been successfully generated`;
          break;

        case 'transcript':
          title = 'Transcript Generated Successfully';
          description = `The Transcription for ${request?.patient_name} has been successfully generated`;
          break;

        case 'codes':
          title = 'Codes Generated Successfully';
          description = `The Codes for ${request?.patient_name} has been successfully generated`;
          break;

        default:
          title = 'Notification';
          description = 'New message received';
          break;
      }

      // 🔹 Load Firebase credentials
      const credentialsPath = path.resolve(
        __dirname,
        '../../../config/firebase-service-account.json',
      );
      const credentials = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));

      if (!credentials.project_id) {
        this.logger.error('Project ID missing in Firebase credentials');
        return;
      }

      const projectId = credentials.project_id;

      // 🔹 Google Auth
      const client = new google.auth.GoogleAuth({
        credentials,
        scopes: ['https://www.googleapis.com/auth/firebase.messaging'],
      });
      const accessToken = await client.getAccessToken();

      // 🔹 Prepare payload
      const payload = {
        message: {
          [topicField]: notificationTopic,
          notification: {
            title,
            body: description,
          },
          data: {
            metadata: JSON.stringify(notificationData),
          },
        },
      };

      const response = await axios.post(
        `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );

      this.logger.log(`✅ Firebase notification sent successfully`);
      return {
        response: response.data,
        status: 200,
      };
    } catch (error) {
      this.logger.error('❌ Failed to send Firebase notification', error);
      throw error;
    }
  }
}
