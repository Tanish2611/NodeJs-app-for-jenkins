pipeline {
  agent any
  options {
    timestamps()
    buildDiscarder(logRotator(numToKeepStr: '30'))
  }
  environment {
    REGISTRY     = "docker.io"
    IMAGE        = "21700307/be-sample"
    // Docker Hub credential ID (exact one you provided)
    DOCKER_CREDS = "ac2cc36c-f9b0-4099-8ab1-8d8bad97dab8"
  }

  stages {
    stage('Checkout') {
      steps { checkout scm }  // GitLab creds are set in the Jenkins job (ID: 895c670a-33db-41ec-94de-25e34ae764ca)
    }

    stage('Install & Test (Node 16 via DinD)') {
      steps {
        sh '''
          set -eux
          tar -C "$WORKSPACE" -cz . \
          | docker run --rm -i node:16 sh -lc '
              set -eux
              mkdir -p /app
              tar -xz -C /app
              cd /app
              node -v && npm -v
              npm install
              JEST_JUNIT_OUTPUT=junit.xml npx jest --ci --reporters=default --reporters=jest-junit || true
              echo "__JUNIT_START__"; cat junit.xml || true; echo "__JUNIT_END__"
            ' \
          | tee test-output.log \
          | awk "/__JUNIT_START__/{f=1;next} /__JUNIT_END__/{f=0} f{print}" > junit.xml
          test -s junit.xml
        '''
      }
      post {
        always {
          script {
            def tr = junit 'junit.xml'
            archiveArtifacts artifacts: 'test-output.log', allowEmptyArchive: true
            currentBuild.result = (tr?.getFailCount() == 0 ? 'SUCCESS' : 'UNSTABLE')
          }
        }
      }
    }

    stage('Security Scan (OWASP Dependency-Check)') {
      steps {
        sh '''
          set -eux
          mkdir -p odc
          tar -C "$WORKSPACE" -cz . \
          | docker run --rm -i -v dependency-check-data:/usr/share/dependency-check/data \
              --entrypoint sh owasp/dependency-check:latest -lc "
                set -eux
                mkdir -p /src /report
                tar -xz -C /src
                /usr/share/dependency-check/bin/dependency-check.sh --scan /src --format HTML --out /report --failOnCVSS 7 || true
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
  }

  post {
    always {
      echo "Pipeline completed. Logs, test results, and security report archived."
    }
  }
}
