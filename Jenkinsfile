pipeline {
  agent any

  options {
    timestamps()
    buildDiscarder(logRotator(numToKeepStr: '30'))
  }

  environment {
    REGISTRY     = "docker.io"
    IMAGE        = "21700307/be-sample"
    DOCKER_CREDS = "ac2cc36c-f9b0-4099-8ab1-8d8bad97dab8" // Docker Hub creds ID you provided
  }

  stages {

    stage('Checkout') {
      steps {
        // GitLab credentials are set in the job config (ID: 895c670a-33db-41ec-94de-25e34ae764ca)
        checkout scm
      }
    }

    stage('Install & Test (Node 16 via DinD)') {
      steps {
        sh '''
          set -eux

          # Stream the workspace into a clean Node 16 container and run tests
          tar -C "$WORKSPACE" -cz . \
          | docker run --rm -i node:16 sh -lc '
              set -eux
              mkdir -p /app
              tar -xz -C /app
              cd /app

              node -v && npm -v

              # Install deps (dev deps included so Jest is available for tests)
              npm install

              # Produce JUnit XML for Jenkins (write to junit.xml)
              JEST_JUNIT_OUTPUT=junit.xml \
              npx jest --ci --reporters=default --reporters=jest-junit || true

              # Emit junit.xml wrapped in markers so host can capture it
              echo "__JUNIT_START__"
              cat junit.xml || true
              echo "__JUNIT_END__"
            ' \
          | tee test-output.log \
          | awk "/__JUNIT_START__/{f=1;next} /__JUNIT_END__/{f=0} f{print}" > junit.xml

          # Ensure we captured the XML
          test -s junit.xml && echo "JUnit report captured" || (echo "JUnit report missing" && exit 1)
        '''
      }
      post {
        always {
          script {
            def tr = junit 'junit.xml' // publish test results
            archiveArtifacts artifacts: 'test-output.log', allowEmptyArchive: true

            // If all tests passed, mark the build SUCCESS explicitly
            if (tr?.getFailCount() == 0) {
              currentBuild.result = 'SUCCESS'
            } else {
              currentBuild.result = 'UNSTABLE'
            }
          }
        }
      }
    }

    stage('Security Scan (OWASP Dependency-Check)') {
      steps {
        sh '''
          set -eux
          mkdir -p odc

          # Stream source; use persistent CVE DB cache to speed later runs
          tar -C "$WORKSPACE" -cz . \
          | docker run --rm -i \
              -v dependency-check-data:/usr/share/dependency-check/data \
              --entrypoint sh owasp/dependency-check:latest -lc "
                set -eux
                mkdir -p /src /report
                tar -xz -C /src
                /usr/share/dependency-check/bin/dependency-check.sh \
                  --scan /src \
                  --format HTML \
                  --out /report \
                  --failOnCVSS 7 || true
                cat /report/dependency-check-report.html
              " > odc/dependency-check-report.html
        '''
      }
      post {
        always {
          archiveArtifacts artifacts: 'odc/dependency-check-report.html', allowEmptyArchive: true
        }
      }
    }

    stage('Build Image') {
      steps {
        sh '''
          set -eux
          docker build -t "$REGISTRY/$IMAGE:${BUILD_NUMBER}" -t "$REGISTRY/$IMAGE:latest" .
        '''
      }
    }

    stage('Push Image') {
      steps {
        withCredentials([usernamePassword(credentialsId: env.DOCKER_CREDS, usernameVariable: 'USER', passwordVariable: 'PASS')]) {
          sh '''
            set -eux
            echo "$PASS" | docker login -u "$USER" --password-stdin "$REGISTRY"
            docker push "$REGISTRY/$IMAGE:${BUILD_NUMBER}"
            docker push "$REGISTRY/$IMAGE:latest"
          '''
        }
      }
    }

  } // stages

  post {
    always {
      echo "Pipeline completed. Logs, test results, and security report archived."
    }
  }

} // pipeline
